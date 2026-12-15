# Deployment & Local Setup

## Local Development

### Static Projects (`calculator`, `netflix-login`, `nio-ai`, `sports-club`)
Open the desired `index.html` file directly in any modern browser, or serve the `src/` directory with a local static server:

```bash
npx serve src
# or
python -m http.server 8000 --directory src
```

### BusGo (`src/bus-go`)
BusGo uses Vite + React and requires Node.js (v18+ or v20 LTS recommended):

```bash
cd src/bus-go
npm install
npm run dev
```

To create a production build:

```bash
cd src/bus-go
npm run build
npm run preview
```

## GitHub Actions CI & Pages Deployment

- **CI (`.github/workflows/ci.yml`)**: Runs repository structure and UTF-8 encoding tests (`node --test tests/*.test.mjs`) and verifies that `src/bus-go` builds cleanly on every push and pull request to `main`.
- **Pages (`.github/workflows/pages.yml`)**: Builds `src/bus-go` with `--base=/my-projects/bus-go/`, copies `src/index.html` and `src/404.html` to `_site/`, stages all 5 projects, and deploys the static bundle to GitHub Pages without committing `assets/` or `dist/` into the repository.

> **Important GitHub Settings Requirement:** In **Settings -> Pages -> Build and deployment -> Source**, select **GitHub Actions** (not *Deploy from a branch*), otherwise GitHub's branch Jekyll build will overwrite `_site/` and serve `README.md` with 404s on `/bus-go/` and the other app routes.
