# Wunschzettel Home Assistant Add-on

Home Assistant builds the add-on using this directory as its build context. The Dockerfile downloads the application sources (`package.json`, `server.js`, and `public/`) from the repository root during the build.

## Installation

1. In Home Assistant, add `https://github.com/Steini2402/wunschzettel` as an add-on repository.
2. Install and start **Wunschzettel**.
3. Open it from the sidebar or select **Open Web UI**.

The SQLite database is stored persistently at `/data/wunschzettel.sqlite`.
