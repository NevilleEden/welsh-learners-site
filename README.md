# Welsh learners' site · Dy lwybr di i'r Gymraeg

A free, curated directory of resources for learning Welsh, north and south, plus links to our own tools (Idiomau, Geirfa, Odliadur).

Live: https://welsh-learners-site.vercel.app

## How it works

A static site with no build step:

- `index.html`, `styles.css`, `app.js`: the page and its filters
- `site.config.js`: the site name and strapline (the name is still being decided; leave `name` empty to show the strapline)
- `data/directory.json`: every directory entry

## Adding or changing an entry

Edit `data/directory.json`, keeping the same fields as the other entries, and update `"updated"` at the top. Commit and push: Vercel redeploys automatically.

Entries with `"type": "Own tool"` also appear in the "Ein hoffer ni · Our own tools" showcase.

Deployed automatically by Vercel whenever `main` changes.
