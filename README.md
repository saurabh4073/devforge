# DevForge

A lightweight, elegant, privacy-first collection of **21 developer tools**, built with React, TypeScript and Vite. No database, backend, authentication, or paid API required.

## Run locally

Requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Production build

```bash
npm run build
npm run preview
```

## Deploy publicly (free-tier eligible)

1. Push this folder to a GitHub repository.
2. Import the repository into Vercel or Netlify.
3. Set build command to `npm run build` and output directory to `dist`.
4. Deploy. Your site will get a public URL. Hosting plans have limits and terms.

For GitHub Pages, set the repository's Pages deployment to use a GitHub Actions workflow that builds the Vite project and uploads `dist`. Vite's `base: './'` supports project subpaths.

## Included utilities

JSON formatter, JSON minifier, JSON diff, JWT decoder, Base64, URL encoding, UUID generator, Unix timestamp converter, time zone converter, regex tester, text diff, SHA hashing, color converter, CSV ↔ JSON, password generator, CSS gradient, CSS box shadow, SQL formatter (basic), text case, lorem ipsum, HTML entities.

## Privacy and limitations

- All tool processing happens locally in the browser; input content is not sent to a DevForge backend.
- Theme and favorite tool IDs are stored in browser localStorage.
- JWT decoding **does not** verify signatures.
- SQL formatting is a lightweight readability formatter, not a full SQL parser.
- Text diff is a simple line-by-line comparison, not a full edit-distance algorithm.
- CSV conversion handles standard quoting and escaped quotes, but complex non-tabular data needs additional handling.
- Time zone conversion uses the browser's IANA time zone data. Nonexistent DST times are rejected; ambiguous fall-back times are resolved by the browser-dependent offset iteration and should be checked for critical scheduling.
- The font stylesheet requests DM Sans and Manrope from Google Fonts; system fonts are used if unavailable. Remove the import in `styles.css` for a fully offline/no-third-party-font setup.
- Password generation uses browser cryptographic randomness. Avoid using clipboard or browser extensions with secrets you cannot expose.

## License

MIT — see LICENSE.
