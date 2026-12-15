# Contributing to my-projects

Thank you for considering contributing to **Sachin9671/my-projects**! Contributions of bug fixes, feature enhancements, tests, and documentation improvements are always welcome.

## Getting Started

1. Fork the repository on GitHub.
2. Clone your fork locally:
   ```bash
   git clone https://github.com/<your-username>/my-projects.git
   cd my-projects
   ```
3. Create a descriptive feature or fix branch from `main`:
   ```bash
   git checkout -b fix/busgo-route-encoding
   ```

## Repository Rules

- Keep all project source folders inside `src/` (`bus-go`, `calculator`, `netflix-login`, `nio-ai`, `sports-club`).
- Keep all documentation inside `docs/` and tests inside `tests/`.
- Do **not** commit compiled `assets/`, `dist/`, or `node_modules/` directories.
- Save all source, markdown, HTML, CSS, and JSON files in clean **UTF-8 without BOM**.
- In `src/bus-go`, use `Rs.` for currency amounts and `to` for route/navigation connectors rather than raw symbols that may render improperly across environments.

## Local Testing

Run the repository validation tests (requires Node.js 18+):

```bash
node --test tests/*.test.mjs
```

To test `src/bus-go` locally:

```bash
cd src/bus-go
npm install
npm run dev
npm run build
```

## Coding Style

- Formatting follows `.config/.editorconfig` and `.config/.prettierrc.json` (2-space indentation, UTF-8, LF line endings).
- Keep changes focused and modular.
- Update `docs/` and `CHANGELOG.md` when introducing user-facing changes.

## Submitting a Pull Request

1. Ensure all checks in `tests/` pass.
2. Open a pull request against `main` using the [Pull Request Template](./.github/PULL_REQUEST_TEMPLATE.md).
3. Reference any related issue numbers in your PR description.

By participating in this project, you agree to abide by our [Code of Conduct](./CODE_OF_CONDUCT.md).
