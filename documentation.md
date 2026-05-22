# NyveMedia v2.0 — Documentation

Version: 2.0
Date: 2026-05-22

---

## Overview

NyveMedia is a single-page static web app for downloading media from social platforms (YouTube, TikTok, Facebook, Instagram) and converting shared file links (Google Drive, Dropbox, MediaFire) into direct download URLs.

This documentation explains the project layout, how the Direct converter works, how to configure API keys/endpoints, how to edit UI text and behavior, deployment notes, and troubleshooting steps for buyers or integrators.

---

## Project files (summary)

- `index.html` — Entrypoint HTML. References `style.css`, `config.js`, and `app.js`.
- `style.css` — Visual styles, layout, helper classes (e.g., `.hidden`, `.platform-badge`, `.res-grid`).
- `config.js` — Configuration constants (API keys, hostnames, platform patterns, durations).
- `app.js` — Main app logic: DOM bindings, mode switching, API requests, direct converter, and downloads.
- `tmp_check.js` (optional) — legacy/temporary script; safe to remove if unused.
- `documentation.md` / `documentation.html` — This documentation.

---

## How it works (high level)

1. User pastes a URL into the input box.
2. App detects platform via patterns in `CONFIG.PLATFORMS`.
3. Two modes:
   - Social: app posts the URL to the RapidAPI backend (`autolink`) and receives metadata + downloadable media URLs. The UI lists format/resolution chips to download.
   - Direct: client-side conversion attempts to rewrite shared-file links (Drive, Dropbox, MediaFire) to direct download URLs without server calls.
4. Download is initiated by creating an `<a>` element and calling `.click()` (opens a new tab or triggers download depending on browser).

---

## Configuration (`config.js`)

Open `config.js` and review fields. Key entries:

- `CONFIG.RAPIDAPI_KEY` — RapidAPI key. Replace with your key before production.
- `CONFIG.RAPIDAPI_HOST` — API host (used in `realApiFetch`).
- `CONFIG.PLATFORMS` — Array of platform definitions. Each item has `label`, `regex` (JS RegExp), `cls`, and `icon`.
- `CONFIG.INTRO_SCREEN_DURATION` — Milliseconds before the intro overlay hides.
- `CONFIG.TOAST_DURATION` — Toast visible time in ms.
- `CONFIG.FEEDBACK_ENDPOINT` and `CONFIG.FEEDBACK_EMAIL` — Feedback delivery; adjust for your backend or leave mailto fallback.

When editing `config.js`:
- Keep values string-escaped. Example:

```js
const CONFIG = {
  RAPIDAPI_KEY: 'your-rapidapi-key-here',
  RAPIDAPI_HOST: 'neondl.p.rapidapi.com',
  PLATFORMS: [
    { label: 'YouTube', regex: /youtube\.com|youtu\.be/, cls: 'youtube', icon: '<svg.../>' },
    // ...
  ],
};
```

Security note: do not commit secrets to public repositories; prefer environment-provided builds or server-side injection for production.

---

## Direct converter logic (client-side)

The converter is implemented in `app.js` as `convertDirectLink(url)` with cases for:

- Google Drive: converts `/file/d/ID` or `?id=ID` → `https://drive.google.com/uc?export=download&id=ID`.
- Dropbox: sets `dl=1` query param to force direct download.
- MediaFire: appends `/download` to path if necessary.
- Fallback: returns original URL.

UI wiring:
- Enter `Direct` mode (UI toggle) to reveal the converter input (`#directSection`) and perform the conversion.
- `analyzeLink()` will run `convertDirectLink()` immediately in Direct mode and enable `Copy` / `Download` buttons when there is a converted link.

If conversion fails for a provider (for example, Drive requiring confirm pages for large files), a server-side fetch or a third-party conversion service may be required.

---

## Editing the UI and behavior

- For text changes (labels, copy, help text), edit `index.html` strings directly.
- To change where CSS variables or classes apply, update `style.css` and keep class names consistent with `app.js` (`id` & `class` selectors referenced in code).
- To add a new platform detection pattern, add a new object to `CONFIG.PLATFORMS` in `config.js` with a proper `regex` and `cls` value that matches existing CSS platform classes.

Example: add `Vimeo` detection

```js
CONFIG.PLATFORMS.push({
  label: 'Vimeo',
  regex: /vimeo\.com/i,
  cls: 'vimeo',
  icon: '🎬'
});
```

You may also add a `.platform-badge.vimeo { /* styles */ }` rule to `style.css`.

---

## API usage (RapidAPI)

- `app.js` uses `fetch()` to POST to:
  `https://${CONFIG.RAPIDAPI_HOST}/v1/social/autolink`

- Headers required:
  - `Content-Type: application/json`
  - `x-rapidapi-host: CONFIG.RAPIDAPI_HOST`
  - `x-rapidapi-key: CONFIG.RAPIDAPI_KEY`

- Response expectation: JSON containing `title`, `thumbnail`, `duration`, `medias` (array with `url`, `type`, `formatId`, `label`, etc.). The client maps this into `formats` used by the UI.

If you want to use your own backend:
1. Implement an endpoint that accepts `{ url }` and returns the JSON structure expected by `realApiFetch` (see `app.js` mapping block).
2. Update `CONFIG.RAPIDAPI_HOST` to your host and adjust headers / key handling in `realApiFetch` accordingly.

---

## Deployment

This is a static site — you can host it on any static host (Netlify, Vercel, GitHub Pages, S3 + CloudFront, etc.). Steps:

1. Ensure `config.js` contains production API keys or points to your production backend.
2. Bundle/minify if desired. No build step required.
3. Upload these files to your static host root:
   - `index.html`, `style.css`, `config.js`, `app.js`, plus any assets.

Browser requirements: modern browsers with `fetch` and `clipboard` permissions for Paste/Copy (Clipboard API). Some direct download behaviors depend on browser settings (CORS, popup blocking).

---

## Security & Privacy

- Never expose private API keys in public repos. For production, consider a server-side proxy or serverless function that holds secrets.
- The app disables `contextmenu` and copy selection globally — these are UI preferences implemented in `app.js`. You can remove that behavior by deleting the corresponding `document.addEventListener(...)` lines in `app.js`.
- For GDPR/Privacy: if you collect feedback via `CONFIG.FEEDBACK_ENDPOINT`, ensure you have a privacy policy and secure transport (HTTPS).

---

## Troubleshooting

1. Direct UI shows "Converted link ready" but copy/download controls are hidden:
   - Ensure `#directSection` is visible. The app removes `.hidden` and opens the `settingsPanel` when switching to Direct mode.
   - If `.hidden { display: none !important }` exists, make sure `app.js` removes the class when setting Direct mode.

2. RapidAPI fetch fails:
   - Check `CONFIG.RAPIDAPI_KEY` and `CONFIG.RAPIDAPI_HOST` in `config.js`.
   - Confirm CORS and network connectivity. Use browser console to inspect network request and response body.

3. Large Drive files return a confirmation page instead of a direct file:
   - Drive may require a server-side fetch that handles the confirmation token. Consider implementing server-side flow or using Drive API with proper OAuth.

4. Downloads open new tab but do not auto-save:
   - Browser can block automatic downloads or ignore `download` attribute for cross-origin links. Use a server-side proxy or CORS-friendly host to serve files with proper headers.

---

## Extending functionality

- Add more platform recognizers in `CONFIG.PLATFORMS`.
- Add server-side conversion endpoints for providers requiring token exchange.
- Improve format discovery by enriching the `realApiFetch` mapping in `app.js` — include `filesize`, bitrate, or audio bitrate if available.

---

## Testing

- Manual: open `index.html` locally in a browser and test both Social and Direct modes. Use browser devtools (Console & Network) to inspect behavior.
- Automated: since this is static JS/DOM logic, you can add unit tests with a headless browser (Puppeteer or Playwright) to simulate paste/analyze/download flows.

---

## Support & Contact

For purchase/enterprise support contact: NyzeX Studio (see `index.html` footer link). Include steps to reproduce, browser + OS, and example URL.

---

## License

Shipper should consult license terms; for internal use, keep private keys secure. This codebase contains no third-party license text; add your license file if required.

---

## How to fully edit the website

This section walks a buyer or integrator through making UI, behavior, and API changes across the project.

- Overview of areas to edit:
   - `index.html`: page structure, text, markup, and placement of components (input, converter, media-info, buttons).
   - `style.css`: visual styling, spacing, responsive behavior, theming variables, and new utility classes.
   - `config.js`: platform detection definitions, API host/key, timeouts, and feature flags.
   - `app.js`: application logic, DOM bindings, mode behaviour, API calls and client-side converters.

- Safe editing workflow:
   1. Create a backup branch/folder before large edits.
   2. Make incremental changes to one area (HTML → CSS → JS) and test locally in a browser.
   3. Use browser DevTools to inspect elements and console logs for runtime errors after each change.
   4. If changing `id` or `class` names in `index.html`, update corresponding selectors in `app.js` and `style.css`.

- Adding/removing UI controls:
   - Add the element to `index.html` with a unique `id`.
   - Add or update styles in `style.css`.
   - Bind events in `app.js` (add `document.getElementById('yourId')` and attach `.addEventListener(...)`).

- Internationalization / text updates:
   - Replace literal strings in `index.html` where appropriate.
   - For larger translations, extract UI strings into a simple `strings.js` object and reference keys in `app.js` and templates.

- Theme and colors:
   - Edit gradients and color tokens directly in `style.css` or convert them to CSS variables at the top of the file for easy theme swapping.

## Replacing or customizing the API

If you want to replace the RapidAPI integration with your own backend or a different service, here are the steps and expectations.

- Two integration points exist:
   1. `config.js` — update `RAPIDAPI_HOST` (or add `CUSTOM_API_HOST`) and remove any public keys you don't want shipped.
   2. `app.js` — the function `realApiFetch(url)` performs the POST and maps the remote response into the internal shape used by the UI.

- Minimal server contract (what `realApiFetch` expects):
   Respond with JSON having at least these fields (names can be adapted, but mapping must be updated in `realApiFetch`):

```json
{
   "title": "Video title",
   "thumbnail": "https://...jpg",
   "duration": 123, // seconds
   "source": "youtube",
   "author": "Uploader name",
   "medias": [
      { "url": "https://...mp4", "type": "video", "formatId": "1", "label": "1080p", "ext": "mp4" },
      { "url": "https://...mp3", "type": "audio", "formatId": "2", "label": "128k", "ext": "mp3" }
   ]
}
```

- Example simple Node/Express endpoint (illustrative):

```js
// server.js (example)
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(bodyParser.json());

app.post('/api/analyze', async (req, res) => {
   const { url } = req.body;
   // Implement fetching/parsing logic here (yt-dlp, custom scrapers, or third-party services)
   // Return the JSON shape described above
   res.json({ /* ... */ });
});

app.listen(3000);
```

- Update `realApiFetch` in `app.js` to point to your endpoint and adapt header/auth as needed. Example replacement snippet:

```js
async function realApiFetch(url) {
   const resp = await fetch(CONFIG.CUSTOM_API_HOST + '/api/analyze', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
   });
   if (!resp.ok) throw new Error('API failed');
   const data = await resp.json();
   // Map fields from your server to the client model used below
}
```

- CORS and hosting notes:
   - Your backend must allow CORS from the domain(s) hosting the site or you must proxy requests server-side.
   - Avoid embedding private API keys in client JavaScript. Keep secrets on the server and sign requests if needed.

- Testing the replacement:
   1. Run your backend locally and update `config.js` to point to `http://localhost:3000` (or the correct host).
   2. Use the browser devtools Network tab to verify the POST body and server response.
   3. Ensure `app.js` mapping populates `formats` with `download_url`/`format_id`/`ext` so UI chips render correctly.

---

If you want, I can also generate a small example Express.js backend that wraps `yt-dlp` (or another extractor) and returns the expected JSON format so you can test end-to-end locally. Say the word and I'll scaffold it here.

