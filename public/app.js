const $ = selector => document.querySelector(selector);
const home = $('#home');
const listView = $('#list-view');
const created = $('#created');
const errorBox = $('#error');
const pathParts = location.pathname.split('/').filter(Boolean);
const mode = pathParts[0] === 'w' ? 'public' : pathParts[0] === 'manage' ? 'manage' : 'home';
const slug = mode === 'home' ? null : pathParts[1];
const manageToken = mode === 'manage' ? pathParts[2] : null;

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
  window.setTimeout(() => { errorBox.hidden = true; }, 5000);
}
async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(manageToken ? { 'x-manage-token': manageToken } : {}), ...options.headers }
  });
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error || 'Das hat leider nicht funktioniert.');
  return data;
}
function escapeShareUrl() { return `${location.origin}/w/${slug}`; }
async function copyText(value, button) {
  try {
    await navigator.clipboard.writeText(value);
    if (button) { const previous = button.textContent; button.textContent = 'Kopiert!'; setTimeout(() => { button.textContent = previous; }, 1600); }
  } catch { showError('Kopieren nicht möglich. Bitte den Link manuell markieren.'); }
}

async function renderList() {
  try {
    const data = await request(`/api/lists/${encodeURIComponent(slug)}`);
    $('#list-name-heading').textContent = data.name;
    $('#list-label').textContent = data.managed ? 'Dein Wunschzettel' : 'Gemeinsam Wünsche erfüllen';
    $('#add-form').hidden = !data.managed;
    $('#list-help').textContent = data.managed
      ? 'Verwaltungsmodus: Wünsche hinzufügen oder entfernen. Die Liste aktualisiert sich automatisch.'
      : 'Tippe auf „Ich schenke das“, um einen Wunsch zu übernehmen. Die Liste aktualisiert sich automatisch.';
    const list = $('#wish-list');
    list.replaceChildren();
    for (const wish of data.wishes) {
      const item = document.createElement('li');
      item.className = `wish-item${wish.claimed ? ' claimed' : ''}`;
      const details = document.createElement('div');
      details.className = 'wish-details';
      const text = document.createElement('span');
      text.className = 'wish-text';
      text.textContent = wish.text;
      details.append(text);
      if (wish.buyUrl) {
        const buyLink = document.createElement('a');
        buyLink.className = 'button tiny secondary';
        buyLink.textContent = 'Bei Klick kaufen';
        buyLink.href = wish.buyUrl;
        buyLink.target = '_blank';
        buyLink.rel = 'noopener noreferrer';
        buyLink.style.display = 'inline-block';
        buyLink.style.marginTop = '0.5rem';
        details.append(buyLink);
      }
      item.append(details);
      if (data.managed) {
        if (wish.claimed) {
          const reset = document.createElement('button');
          reset.className = 'button tiny secondary';
          reset.textContent = 'Zurücksetzen';
          reset.title = 'Übernahme zurücksetzen';
          reset.addEventListener('click', async () => {
            try { await request(`/api/lists/${slug}/wishes/${wish.id}/reset`, { method: 'POST' }); await renderList(); }
            catch (e) { showError(e.message); }
          });
          item.append(reset);
        }
        const remove = document.createElement('button');
        remove.className = 'button tiny delete';
        remove.textContent = 'Entfernen';
        remove.addEventListener('click', async () => {
          try { await request(`/api/lists/${slug}/wishes/${wish.id}`, { method: 'DELETE' }); await renderList(); }
          catch (e) { showError(e.message); }
        });
        item.append(remove);
      } else if (wish.claimed) {
        const badge = document.createElement('span');
        badge.className = 'badge';
        badge.textContent = 'Wird geschenkt';
        item.append(badge);
      } else {
        const claim = document.createElement('button');
        claim.className = 'button tiny claim';
        claim.textContent = 'Ich schenke das';
        claim.addEventListener('click', async () => {
          claim.disabled = true;
          try { await request(`/api/lists/${slug}/wishes/${wish.id}/claim`, { method: 'POST' }); await renderList(); }
          catch (e) { showError(e.message); }
        });
        item.append(claim);
      }
      list.append(item);
    }
    $('#empty-state').hidden = data.wishes.length > 0;
    $('#copy-share').onclick = event => copyText(escapeShareUrl(), event.currentTarget);
    listView.hidden = false;
    home.hidden = true;
    created.hidden = true;
  } catch (e) { showError(e.message); }
}

if (mode === 'home') {
  home.hidden = false;
  $('#create-form').addEventListener('submit', async event => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('button');
    button.disabled = true;
    try {
      const result = await request('/api/lists', { method: 'POST', body: JSON.stringify({ name: $('#list-name').value }) });
      const shareUrl = `${location.origin}/w/${result.slug}`;
      const manageUrl = `${location.origin}/manage/${result.slug}/${result.manageToken}`;
      $('#share-url').value = shareUrl;
      $('#manage-url').value = manageUrl;
      $('#open-manage').href = manageUrl;
      home.hidden = true;
      created.hidden = false;
    } catch (e) { showError(e.message); button.disabled = false; }
  });
  document.querySelectorAll('.copy-button').forEach(button => button.addEventListener('click', () => copyText($(`#${button.dataset.copy}`).value, button)));
} else {
  renderList();
  window.setInterval(renderList, 5000);
  if (mode === 'manage') history.replaceState(null, '', `/manage/${slug}/${manageToken}`);
  $('#add-form').addEventListener('submit', async event => {
    event.preventDefault();
    const input = $('#wish-input');
    const buyInput = $('#wish-buy-url');
    const text = input.value.trim();
    if (!text) return;
    try {
      await request(`/api/lists/${slug}/wishes`, {
        method: 'POST',
        body: JSON.stringify({ text, buyUrl: buyInput.value.trim() })
      });
      input.value = '';
      buyInput.value = '';
      await renderList();
    } catch (e) { showError(e.message); }
  });
}
