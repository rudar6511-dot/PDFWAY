# PDFWay

PDFWay is a responsive, browser-based PDF workspace. Supported PDF operations run locally in the browser; this repository does not include a PDF upload/processing backend.

## Run locally

Serve the repository root over HTTP (for example, with a local static-file server) and open the served URL. For PWA installation and service-worker behavior, use HTTPS or localhost. Opening `index.html` directly as a `file://` URL is not a supported test environment.

## Current tool inventory

The interface currently lists these workflows:

- **Implemented workflows in the client:** merge PDFs, extract pages, remove pages, reorder pages, rotate pages, add text watermark, add page numbers, JPG/PNG to PDF, extract text, metadata update/inspection, PDF preview, crop-box trimming, PDF annotation, and raster-based flatten/export.
- **Available with important limitations:** PDF-to-Word is a basic text export, PDF-to-CSV is a basic text-line export, and compression offers lossless optimization or raster-based visual export. Raster export can remove selectable text and may not reduce every file.
- **Not yet a complete implementation:** OCR, password encryption/protection, unlocking encrypted PDFs, robust PDF-to-image download workflow, and visual PDF comparison. Do not treat a visible tool card as proof that the complete workflow is production-ready.

Tool support can change as implementation and browser testing progress. Test with copies of non-sensitive sample documents before relying on output.

## Authentication status

The client contains a Supabase Auth integration in `auth.js` for email OTP and Google OAuth, plus account/session UI. It is **not ready to sign in until configured**:

1. Set the Supabase Project URL and Publishable Key in `supabase-config.js`.
2. Enable Email authentication and configure the email OTP template/provider in Supabase.
3. Configure Google OAuth credentials in Supabase.
4. Add the deployed site URL and allowed redirect URLs in Supabase Auth URL configuration.

Only the Supabase publishable key belongs in browser code. Never put a service-role key or other secret in this repository. Actual OTP delivery and Google OAuth depend on the external Supabase project configuration and have not been verified by this repository alone.

## Privacy and security

- Supported PDF operations are intended to process files locally in the browser.
- The app loads third-party libraries and fonts from CDNs; those dependencies make network requests. Review and pin/vendor dependencies before using the site for confidential documents.
- OCR, if enabled in a future implementation, may download language data from its provider. Review that network behavior before using sensitive documents.
- Avoid adding server-side file storage unless a feature truly requires it. If remote processing is introduced, disclose it clearly and delete temporary uploads promptly.
- This is an evolving project, not a security-audited document service.

## PWA

The service worker caches the app shell. Third-party CDN libraries are not currently part of the local app-shell cache, so some tools may require an internet connection, especially after a fresh install or when offline.

## Verification

A successful JavaScript syntax check or isolated helper test does not establish that a complete PDF workflow works in a real browser. Before release, test each tool with multi-page PDFs, scanned PDFs, malformed/encrypted files, large files, and mobile viewport sizes. Confirm that downloads open correctly and that temporary object URLs, canvases, PDF.js documents, and workers are released after use.


## PDF sample gallery

The homepage includes six friendly, downloadable sample PDFs: study planner, monthly budget basics, weekend travel checklist, student profile template, healthy habits guide, and science project notes. Samples are generated in the browser with PDF-Lib; no sample file is uploaded.

## PDF AI Assistant setup

The preview workflow includes an assistant panel that extracts selectable PDF text in the browser and sends that text plus the user's question to a Supabase Edge Function. Scanned/image-only PDFs need OCR first. The PDF itself is not uploaded.

Deploy `supabase/functions/pdf-assistant/index.ts` as a Supabase Edge Function named `pdf-assistant`, then set these server-side secrets in the Supabase project:

- `GEMINI_API_KEY` — your Google AI Studio Gemini API key (never put this in browser code or GitHub).
- `GEMINI_MODEL` — optional; defaults to `gemini-3.8-flash`.

Also set `url` and `publishableKey` in `supabase-config.js`. The assistant will show a setup message until the function and secrets are configured. The function limits document text size and treats PDF text as untrusted input. Review your privacy notice before launch; extracted document text is sent to your configured AI provider for answering.
