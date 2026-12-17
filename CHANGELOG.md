# Changelog

All notable changes to this repository will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.1.0] - 2026-12-15

### Added
- Unified Showcase Portal (`src/index.html`) deployed at the GitHub Pages root (`_site/index.html`) with live stack filters.
- Missing BusGo Tailwind/PostCSS configuration (`tailwind.config.js`, `postcss.config.js`), `package-lock.json`, Windows launchers (`Run_BusGo.bat`, `Install_And_Run.bat`), and Vite `public/` assets (`bus-icon.svg`, `images/meals/`).
- Full modular source files (`index.html`, `styles.css`, `app.js`, `README.md`, `Run_*.bat`, plus `app.py` and `requirements.txt` for `nio-ai`) across all four static apps.
- Root `package.json` with workspace scripts (`test`, `serve`, `dev:bus-go`, `build:bus-go`, `preview:bus-go`).
- Custom SVG documentation banners (`docs/images/hero-banner.svg`, `docs/images/docs-banner.svg`, `docs/images/showcase-preview.svg`).
- Expanded repository tests verifying Showcase Hub links, router basename configuration, and safe calculator parsing.

### Changed
- Redesigned `README.md` and `docs/README.md` with visual showcase preview, Mermaid CI/Pages diagram, and clean UTF-8 formatting.
- Upgraded all four static apps (`calculator`, `netflix-login`, `nio-ai`, `sports-club`) with keyboard support, safe math parsing, inline feedback, responsive particle canvas, and interactive search/demo helpers.

### Fixed
- Configured `BrowserRouter` in `src/bus-go/src/App.jsx` with `basename={import.meta.env.BASE_URL}` so GitHub Pages subpath hosting routes cleanly.

## [2.0.0] - 2026-12-15

### Added
- Standard open-source repository structure with `.github/`, `.config/`, `docs/`, `src/`, and `tests/`.
- GitHub Issue templates (`bug_report.md`, `feature_request.md`, `config.yml`) and `PULL_REQUEST_TEMPLATE.md`.
- GitHub Actions CI (`ci.yml`) and GitHub Pages deployment (`pages.yml`) workflows.
- Repository tooling configuration in `.config/` (`.editorconfig`, `.prettierrc.json`, `projects.json`).
- Documentation suite in `docs/` (`README.md`, `ARCHITECTURE.md`, `PROJECTS.md`, `DEPLOYMENT.md`).
- Automated structure and UTF-8 / BusGo symbol validation tests in `tests/`.
- Root open-source files: `.gitignore`, `LICENSE`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, and `CHANGELOG.md`.

### Changed
- Moved all five projects (`bus-go`, `calculator`, `netflix-login`, `nio-ai`, `sports-club`) into `src/`.
- Updated `src/bus-go/index.html` to load Vite source entry `/src/main.jsx`.
- Re-saved all repository text files in clean UTF-8 (without BOM).

### Fixed
- Replaced all currency symbols and right-arrow characters in `src/bus-go` with `Rs.` and `to` (including `formatCurrency` in `src/bus-go/src/utils/index.js`) to eliminate mojibake rendering issues.

### Removed
- Removed the prebuilt `bus-go/assets/` directory from source control.

## [1.0.0] - 2026-11-28

### Added
- Initial collection of five web projects: `bus-go`, `sports-club`, `netflix-login`, `calculator`, and `nio-ai`.
