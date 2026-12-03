# yadavharshit0310.github.io

Portfolio of Harshit Yadav, PhD student at Virginia Tech researching agentic AI for architecture, engineering and construction.

Live site: https://yadavharshit0310.github.io

A hand-built static site (no Jekyll, no build step), styled as a construction drawing set.

## Files
- `index.html` – all page content (cover, research, ask-this-site demo, projects, teaching, experience, CV, contact)
- `assets/css/site.css` – styles, including the whiteprint and blueprint themes
- `assets/js/site.js` – interactions: building-to-knowledge-graph drawing, in-browser BM25 search, experience schedule and skills filter, sheet index (Ctrl K)
- `files/Harshit_Yadav_CV.pdf` – the CV linked and embedded on the site
- `.nojekyll` – tells GitHub Pages to serve the files as they are

## Common edits
- **Photo:** add a square photo at `assets/images/headshot.jpg`. Until then the site shows an HY monogram.
- **CV:** replace `files/Harshit_Yadav_CV.pdf` (keep the same name).
- **Experience and skills:** edit the `roles` and `skillGroups` lists in `assets/js/site.js`.
- **Publications:** edit the list under "Publications and presentations" in `index.html`.

The "Ask this site" search indexes the text on the page automatically, so new content is searchable with no extra work.
