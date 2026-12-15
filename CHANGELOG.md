# Changelog

All notable changes to this repository will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
