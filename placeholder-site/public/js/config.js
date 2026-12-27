/* Runtime configuration for the frontend.
 *
 * Leave XPACE_API_BASE empty when the API and site share an origin:
 *   - local:   python server.py  (site + admin + API on http://127.0.0.1:8160)
 *   - Netlify: netlify.toml proxies /api/* and /uploads/* to the backend
 *
 * Cross-origin mode (static frontend calling the backend directly): set the backend URL, e.g.
 *   window.XPACE_API_BASE = 'https://xpacespace-api.onrender.com';
 * and add ALLOWED_ORIGINS=https://your-site.netlify.app to the backend environment.
 */
window.XPACE_API_BASE = window.XPACE_API_BASE || '';
