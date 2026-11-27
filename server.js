const express = require('express');
const Database = require('better-sqlite3');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const app = express();
const port = Number(process.env.PORT || 3000);
const dataDir = process.env.DATA_DIR || path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });
const db = new Database(path.join(dataDir, 'wunschzettel.sqlite'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
  CREATE TABLE IF NOT EXISTS wishlists (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    manage_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS wishes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    wishlist_id INTEGER NOT NULL REFERENCES wishlists(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    claimed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

// Add the optional purchase link to existing databases without losing any wishes.
if (!db.pragma('table_info(wishes)').some(column => column.name === 'buy_url')) {
  db.exec('ALTER TABLE wishes ADD COLUMN buy_url TEXT');
}

app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const makeToken = () => crypto.randomBytes(24).toString('base64url');
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const findList = slug => db.prepare('SELECT * FROM wishlists WHERE slug = ?').get(slug);
const isManager = (list, token) => Boolean(list && token && crypto.timingSafeEqual(Buffer.from(list.manage_hash), Buffer.from(digest(token))));
const cleanText = value => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';

function cleanBuyUrl(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || value.length > 2048) return false;
  try {
    const parsed = new URL(value.trim());
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : false;
  } catch {
    return false;
  }
}

function requireManager(req, res, next) {
  const list = findList(req.params.slug);
  if (!list) return res.status(404).json({ error: 'Wunschzettel nicht gefunden.' });
  if (!isManager(list, req.get('x-manage-token'))) return res.status(403).json({ error: 'Kein Zugriff auf die Verwaltung.' });
  req.wishlist = list;
  next();
}

app.post('/api/lists', (req, res) => {
  const name = cleanText(req.body?.name);
  if (!name || name.length > 80) return res.status(400).json({ error: 'Bitte einen Namen mit höchstens 80 Zeichen eingeben.' });
  const slug = makeToken();
  const manageToken = makeToken();
  db.prepare('INSERT INTO wishlists (slug, name, manage_hash) VALUES (?, ?, ?)').run(slug, name, digest(manageToken));
  res.status(201).json({ slug, manageToken, name });
});

app.get('/api/lists/:slug', (req, res) => {
  const list = findList(req.params.slug);
  if (!list) return res.status(404).json({ error: 'Wunschzettel nicht gefunden.' });
  const wishes = db.prepare('SELECT id, text, claimed, buy_url AS buyUrl FROM wishes WHERE wishlist_id = ? ORDER BY id').all(list.id);
  const managed = isManager(list, req.get('x-manage-token'));
  res.json({ name: list.name, wishes, managed });
});

app.post('/api/lists/:slug/wishes', requireManager, (req, res) => {
  const text = cleanText(req.body?.text);
  if (!text || text.length > 200) return res.status(400).json({ error: 'Ein Wunsch darf 1 bis 200 Zeichen lang sein.' });
  const buyUrl = cleanBuyUrl(req.body?.buyUrl);
  if (buyUrl === false) return res.status(400).json({ error: 'Bitte einen gültigen Kauf-Link mit http:// oder https:// eingeben.' });
  const result = db.prepare('INSERT INTO wishes (wishlist_id, text, buy_url) VALUES (?, ?, ?)').run(req.wishlist.id, text, buyUrl);
  res.status(201).json({ id: Number(result.lastInsertRowid), text, claimed: 0, buyUrl });
});

// A conditional update ensures only one person can claim a wish, even if requests arrive together.
app.post('/api/lists/:slug/wishes/:id/claim', (req, res) => {
  const list = findList(req.params.slug);
  if (!list) return res.status(404).json({ error: 'Wunschzettel nicht gefunden.' });
  const result = db.prepare('UPDATE wishes SET claimed = 1 WHERE id = ? AND wishlist_id = ? AND claimed = 0').run(Number(req.params.id), list.id);
  if (!result.changes) return res.status(409).json({ error: 'Dieser Wunsch wurde bereits übernommen oder existiert nicht.' });
  res.json({ ok: true });
});

app.post('/api/lists/:slug/wishes/:id/reset', requireManager, (req, res) => {
  const result = db.prepare('UPDATE wishes SET claimed = 0 WHERE id = ? AND wishlist_id = ?').run(Number(req.params.id), req.wishlist.id);
  if (!result.changes) return res.status(404).json({ error: 'Wunsch nicht gefunden.' });
  res.json({ ok: true });
});

app.delete('/api/lists/:slug/wishes/:id', requireManager, (req, res) => {
  const result = db.prepare('DELETE FROM wishes WHERE id = ? AND wishlist_id = ?').run(Number(req.params.id), req.wishlist.id);
  if (!result.changes) return res.status(404).json({ error: 'Wunsch nicht gefunden.' });
  res.status(204).end();
});

app.get('/w/:slug', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/manage/:slug/:token', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.listen(port, '0.0.0.0', () => console.log(`Wunschzettel läuft auf Port ${port}`));
