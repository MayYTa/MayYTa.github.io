# mayyta.github.io

Portfolio of Leonardo Juscamayta. React, Vite and Tailwind, published with GitHub Actions.

```bash
pnpm install
pnpm dev      # preview while editing
pnpm build    # same build that GitHub runs (it also runs: pnpm exec tsc --noEmit)
```

Every push to `main` builds and deploys the site (`.github/workflows/deploy.yml`).

## Where things live

- Text, projects, skills, certificates, CV links and music tracks: `src/data/portfolioData.ts`.
  Every text has an English and a Spanish version.
- Images: `public/images/`.
- CVs: `public/*.pdf`, linked from `PROFILE.cvUrl` (one per language).
- RAG demo (`/rag-demo.html`): a second page that plays back recorded runs of the
  [RAG project](https://github.com/MayYTa/rag-model-private_data_protection). To update it, run
  `python scripts/export_demo.py` in that repo and copy its `demo_traces.json` to `src/data/ragDemo.json`.

## Projects

Projects are the `WORKS_DATA` list, shown in that order:

| id | project | repo |
|---|---|---|
| `asclepius` | Asclepius: clinical nutrition RAG for post-bariatric patients | [asclepius_rag_training](https://github.com/MayYTa/asclepius_rag_training) |
| `baf` | Bank account fraud detection (LightGBM) | [baf-fraud-prediction](https://github.com/MayYTa/baf-fraud-prediction) |
| `rag` | RAG on Peru's personal data protection law, with a demo page | [rag-model-private_data_protection](https://github.com/MayYTa/rag-model-private_data_protection) |

To add one, copy an entry and fill every field. Every card needs an image:

- `imageFit: 'contain'` for charts and diagrams. They show on white and open full size when clicked.
- `imageFit: 'cover'` for screenshots.
- `demoUrl: ''` hides the demo button.

`public/images/asclepius_pipeline.svg` is a hand-written diagram; edit its text directly.

Copy metrics and claims from the project's own README or evaluation reports. Every number on
a card should be one you can point to in the repo.

## Updating the CV

1. Export the new CVs as PDF and replace the files in `public/`. If you keep the same file
   names, nothing else changes. If you rename them, update `PROFILE.cvUrl`.
2. Check that the CV and the site say the same things: role and semester (`ABOUT`), projects
   and their numbers (`WORKS_DATA`), skills (`SKILL_GROUPS`) and certificates (`CERTIFICATIONS`).
3. Run `pnpm build`, open `pnpm preview`, and click both CV links (EN and ES).

## What is public

This is a public repo, and everything in `public/` is downloadable from the site:

- **The CVs include your phone number and email.** Anyone can download them, and old versions
  stay in the git history.
- **`aboutme/` is git-ignored on purpose.** It holds the CV source data and the original
  profile photo. Keep anything private there, or outside the repo.
- **`.env`, `dist/` and `node_modules/` are ignored.** The site needs no secrets; don't add any.
- **Music:** only publish tracks whose license allows the file itself to be redistributed,
  for example CC0 or CC BY. A static site has to serve the MP3, so anyone can download it.
  A "free BGM" license that only allows background use is not enough.
