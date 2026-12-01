# Toyota Innova Crysta — Animated Scroll Showcase

Interactive scroll-driven web showcase featuring 235 HD mountain frames (`1280×720`) rendered on a responsive HTML5 `<canvas>`, live **Black / White / Red** website color modes, synchronized story chapters, flagship highlights, technical specs, safety suite, and a test-drive inquiry form.

## Local Development

```bash
npm start
```

Then open http://localhost:3000 in your browser.

## Deploy to Vercel

This project is structured as a zero-build static site (`index.html`, `styles.css`, `app.js`, and `frames/`) with [vercel.json](./vercel.json) configured for edge caching of all 235 frames:

1. Import this GitHub repository in the Vercel dashboard (or run `vercel` CLI).
2. Leave **Framework Preset** as `Other` and **Build Command** empty (or no build step needed).
3. Set **Output Directory** to `.` (default root) and deploy.
