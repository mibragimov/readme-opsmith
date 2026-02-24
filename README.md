# README Opsmith

A tiny web app that **scores a README.md** (heuristic quality checks) and lets you **download an open-source starter pack**:

- `CONTRIBUTING.md`
- `SECURITY.md`
- `CODE_OF_CONDUCT.md`
- `.github/ISSUE_TEMPLATE/*`
- `.github/PULL_REQUEST_TEMPLATE.md`

Why: good READMEs are an easy portfolio multiplier, but most repos ship with missing sections and no contribution/security policy.

## Live demo

- (will be added after deploy)

## Run locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

## How it works

- Parses markdown headings (via `marked` lexer)
- Checks for common sections (Install/Usage/License/Contributing/etc.)
- Looks for a few badge patterns
- Generates a ZIP with common OSS policy/template files

## Deploy (Render)

This repo includes `render.yaml`.

1. Push to GitHub
2. In Render: **New + → Blueprint** → select this repo
3. Deploy

Then update GitHub repo settings:
- **Homepage**: your Render URL
- Repo **description**: mention “README analyzer + OSS starter pack generator”

## License

MIT
