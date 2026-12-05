# mayyta.github.io

Portfolio of Leonardo Juscamayta. React, Vite and Tailwind, published with GitHub Actions.

```bash
pnpm install
pnpm dev      # preview while editing
pnpm build    # same build that GitHub runs
```

- Text, projects, skills, certificates, CV link and music tracks: `src/data/portfolioData.ts`.
- Images: `public/images/`.
- RAG demo (`/rag-demo.html`): a second page that plays back recorded runs of the
  [RAG project](https://github.com/MayYTa/rag-model-private_data_protection). To update it, run
  `python scripts/export_demo.py` in that repo and copy its `demo_traces.json` to `src/data/ragDemo.json`.
