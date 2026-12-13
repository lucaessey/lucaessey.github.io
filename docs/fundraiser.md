# Tillie fundraiser

Tillie is published at [deepfriedpixels.com/fundraiser/](https://deepfriedpixels.com/fundraiser/). The domain redirects to the site's existing www hostname.

The `fundraiser/` folder contains the tested production build, including locally hosted fonts and third-party notices. It is included in `preserveDirectories` so future site builds retain the app.

The manifest, start URL, and service worker scope are relative to this folder. The service worker caches only this app. Projects and receipts are saved in the visitor's browser using IndexedDB.

In Total, expand a receipt and choose Download to save its complete contents as a PNG image. Images are generated on the device and work offline.

The trash icon beside each saved project opens a confirmation dialog. Confirming deletes that project and all its receipts in one transaction, including offline. Other tabs are notified so a deleted project cannot be reopened or restored through a stale editor.

The project-deletion update was built from source commit `4bdfbc006c5f8004a1d53f937402a12786d234c1` on `codex/delete-projects` and tested at desktop and phone sizes.

## Updating the app

The editable React and TypeScript source is maintained in the local `projects/fundraiser` project. Run `npm test` there, then copy the contents of its `dist/` folder into this repository's `fundraiser/` folder. Preserve any retired files according to `AGENTS.md`.

Run this site's build and verify the app at `/fundraiser/` before pushing to `main`. The existing Publish Deep Fried Pixels workflow handles deployment. No new DNS records or root service worker are needed.
