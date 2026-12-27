# xpacespace Website

Production-ready lightweight website for xpacespace with an admin panel for content and image management.

## Features

- Multi-page cinematic public website: Home (hero slider + Introduction, Crew status, Join the crew), About, Capabilities, Vision, Gallery, Contact
- Full-colour photography throughout (no black & white filter)
- Admin panel to edit all site content and images
- Hero banner management (upload/replace/reorder/show-hide/delete)
- Section-based content stored in `data/site.json`
- Image uploads stored in `data/uploads/`
- Contact form messages saved server-side and readable in the admin **Messages** tab
- No external dependencies (Python standard library only)
- Hosting-ready: Netlify frontend + persistent-disk backend (Render / Railway / VPS)

## Requirements

- Python 3.10+ (tested with Python 3.x)

## Run locally

```bash
cd placeholder-site
python server.py
```

Windows:

```bat
run.bat
```

Site: `http://127.0.0.1:8160/`  
Admin: `http://127.0.0.1:8160/admin.html` (not linked anywhere on the public site — open the URL directly; `noindex` meta + `X-Robots-Tag` keep it out of search engines)

## Configuration (environment variables)

- `HOST` (default: `127.0.0.1`; automatically `0.0.0.0` on Render/Railway/Heroku-style hosts)
- `PORT` (default: `8160`; hosts like Render set this automatically)
- `ADMIN_PASSWORD` (default: `admin123` — change this before production)
- `DATA_DIR` (default: `./data` next to `server.py`; on a host, point this at the persistent disk, e.g. `/var/data`)
- `ALLOWED_ORIGINS` (optional; comma-separated origins allowed to call the API cross-origin, e.g. `https://xpacespace.netlify.app`. Not needed with the Netlify proxy setup below.)

On first start with an empty `DATA_DIR`, the backend seeds it from the bundled `data/` folder (`site.json`, `banners.json`, `uploads/`), so your site starts with the current content. Existing files in `DATA_DIR` are never overwritten on restart or redeploy.

Example (PowerShell):

```powershell
$env:HOST="0.0.0.0"
$env:PORT="8160"
$env:ADMIN_PASSWORD="use-a-strong-password"
$env:DATA_DIR="D:\xpacespace-data"
python server.py
```

---

## Deploy — Option 1: Netlify frontend + Python backend (recommended)

The admin panel writes to files (`site.json`, `messages.json`, `uploads/`), so the live site needs a running backend with persistent storage. Netlify can't run `server.py` (it only hosts static files), so split the two:

```text
Visitor / Admin browser
        │
        ▼
Netlify  (static public/ files + admin.html)
        │  proxies /api/*  and  /uploads/*  (status 200 rewrites in netlify.toml)
        ▼
Python backend (server.py)  ──►  persistent disk (DATA_DIR: site.json, messages.json, uploads/)
```

Everything stays on one origin from the browser's point of view, so no CORS or `config.js` changes are needed.

### Step 1 — Deploy the backend

**Render (Blueprint or manual)**

Option A — Blueprint (if `render.yaml` is at the repo root):

1. Push this project to a GitHub/GitLab repo.
2. Render Dashboard → **New → Blueprint** → pick the repo → **Apply**.
3. Enter a strong `ADMIN_PASSWORD` when prompted. Render creates the web service, the 1 GB disk mounted at `/var/data`, and sets `DATA_DIR=/var/data`.
4. Note the service URL, e.g. `https://xpacespace-api.onrender.com`. Test: `https://xpacespace-api.onrender.com/api/health` → `{"ok": true, "service": "xpacespace-site"}`.

Option B — Manual (if the repo root is the parent folder containing `placeholder-site/`):

1. Render Dashboard → **New → Web Service** → connect the repo.
2. **Root Directory**: `placeholder-site` (leave blank if `server.py` is already at the repo root).
3. **Runtime**: Python 3 · **Build Command**: `pip install -r requirements.txt` · **Start Command**: `python server.py`.
4. **Instance Type**: Starter or higher (persistent disks are not available on the free instance type).
5. **Advanced → Add Disk**: name `xpacespace-data`, mount path `/var/data`, size 1 GB.
6. **Environment variables**: `DATA_DIR=/var/data`, `ADMIN_PASSWORD=<strong password>`, `PYTHON_VERSION=3.12.7`.
7. **Health Check Path**: `/api/health`. Deploy and copy the service URL.

> Free trial only: Render's free instance type has no disk and spins down when idle. If you skip the disk and `DATA_DIR`, the site runs, but admin edits and messages are lost on every redeploy/restart.

**Railway (alternative)**

1. Railway → **New Project → Deploy from GitHub repo** → set Root Directory to `placeholder-site` if needed.
2. Add a **Volume** and mount it at `/data`.
3. Variables: `DATA_DIR=/data`, `ADMIN_PASSWORD=<strong password>`. `PORT` is provided by Railway; `Procfile`/Nixpacks starts `python server.py`.
4. **Settings → Networking → Generate Domain** and copy the URL. Test `/api/health`.

**VPS (alternative)**

Run `python server.py` under systemd/supervisor with `ADMIN_PASSWORD`, `HOST=127.0.0.1`, `PORT=8160` and `DATA_DIR=/var/lib/xpacespace` (or keep default `./data`), then reverse-proxy it with Nginx/Caddy over HTTPS. Back up `DATA_DIR` (`site.json`, `messages.json`, `uploads/`).

### Step 2 — Point Netlify at the backend

Open `netlify.toml` and replace `YOUR-BACKEND-HOST` in **both** redirect rules with your backend hostname (no `https://`), for example:

```toml
[[redirects]]
  from = "/api/*"
  to = "https://xpacespace-api.onrender.com/api/:splat"
  status = 200
  force = true

[[redirects]]
  from = "/uploads/*"
  to = "https://xpacespace-api.onrender.com/uploads/:splat"
  status = 200
  force = true
```

Commit and push the change.

### Step 3 — Deploy the frontend on Netlify

1. Netlify Dashboard → **Add new site → Import an existing project** → pick the same repo.
2. If the repo root is the parent folder, set **Base directory** to `placeholder-site`. (If `netlify.toml` and `public/` are already at the repo root, leave it empty.)
3. **Build command**: leave empty. **Publish directory**: `public`.
4. Deploy. Netlify serves `public/` and proxies `/api/*` + `/uploads/*` using `netlify.toml`.

### Step 4 — Verify the live site

- `https://<your-site>.netlify.app/` loads all pages with your content.
- `https://<your-site>.netlify.app/api/health` returns `{"ok": true, "service": "xpacespace-site"}`.
- `https://<your-site>.netlify.app/admin.html` opens the admin panel; log in with `ADMIN_PASSWORD`.
- Upload a banner or logo in admin → image appears on the public site (`/uploads/...` loads through the proxy).
- Submit the contact form → message appears under **Messages** in admin.
- Redeploy the backend (or restart it) → content, messages and uploads are still there (they live on the persistent disk).

### Notes

- **Admin URL** is `https://<your-site>.netlify.app/admin.html` (unlinked from the site, `noindex` header set in `netlify.toml`).
- **Custom domain**: add it on Netlify only; backend URL in `netlify.toml` stays unchanged. Update the absolute URLs in `public/sitemap.xml` and the `Sitemap:` line in `public/robots.txt` to your domain.
- **Backups**: back up the persistent disk (`site.json`, `messages.json`, `uploads/`) or keep a copy of the admin's Advanced JSON.
- **Sessions**: admin tokens live in backend memory, so a backend restart/deploy simply asks you to log in again.
- **Troubleshooting**:
  - `/api/*` returns Netlify 404/502 → `YOUR-BACKEND-HOST` still placeholder, backend asleep/crashed, or root/base directory wrong.
  - First request after idle is slow on Render free instances (spin-up) — disks require a paid instance, which stays awake.
  - Uploaded images 404 → check the `/uploads/*` redirect in `netlify.toml` and the backend `/uploads/` route.

### Optional: direct cross-origin mode (no proxy)

If you'd rather have the static site call the backend directly:

1. In `netlify.toml`, delete the two `[[redirects]]` blocks.
2. Edit `public/js/config.js`: `window.XPACE_API_BASE = 'https://xpacespace-api.onrender.com';`
3. On the backend, set `ALLOWED_ORIGINS=https://<your-site>.netlify.app`.
4. Redeploy both. The frontend prefixes API calls and `/uploads/...` image URLs with `XPACE_API_BASE`, and strips the prefix again before saving content.

---

## Production notes

- Set a strong `ADMIN_PASSWORD`.
- Run behind a reverse proxy (Nginx/Caddy/IIS/Apache) with HTTPS, or use the Netlify + backend setup above.
- Back up `DATA_DIR` (`site.json`, `messages.json`, `uploads/`).
- Uploaded images are validated by content type and magic bytes (PNG/JPG/WebP/GIF, max 12 MB).
- Login and contact endpoints have basic rate limiting.

## Project structure

```text
server.py             (stdlib HTTP server: static site + JSON API + admin writes)
run.bat               (Windows local launcher)
.env.example          (environment variable reference)
requirements.txt      (no third-party dependencies)
render.yaml           (Render Blueprint for the backend + persistent disk)
Procfile              (Railway/Heroku-style start command)
netlify.toml          (Netlify: publish public/ + proxy /api/* and /uploads/* to the backend)
data/
  site.json           (all editable site content; source of truth)
  messages.json       (contact form inbox, created on first message)
  uploads/            (uploaded images; seeded from bundled uploads if DATA_DIR is external)
public/
  index.html          (Home — hero banners + Introduction, Crew status, Join the crew)
  about.html          (About page)
  capabilities.html   (Capabilities page)
  vision.html         (Vision / statement page)
  gallery.html        (Gallery page)
  contact.html        (Contact page)
  admin.html          (admin panel — direct URL only, noindex)
  404.html
  robots.txt
  sitemap.xml
  site.webmanifest
  favicon.svg / favicon.ico / favicon-*.png / apple-touch-icon.png / icon-*.png
  css/style.css
  js/config.js        (optional API base URL)
  js/main.js          (site loader, section binders, banner slider, contact form)
  js/admin.js         (admin panel logic)
  sections/
    hero.html
    intro.html        (Home — Introduction with stats)
    crew.html         (Home — Crew status board)
    join.html         (Home — Join the crew callout)
    about.html
    capabilities.html
    statement.html
    gallery.html
    contact.html
    footer.html
  assets/             (logo, SVG visuals)
```

## Admin

The admin panel supports:
- Hero banner image/text management
- Home page sections: Introduction (image, stats, button), Crew status (editable status rows with state labels), Join the crew (perks, button, note)
- Global brand/nav/logo settings
- About, capabilities, statement, gallery, contact, footer editing
- Messages inbox — every contact form submission is stored in `data/messages.json` and shown under the **Messages** tab (unread badge, mark read/unread, delete)
- Full JSON editor (advanced mode) for complete control over `site.json`
