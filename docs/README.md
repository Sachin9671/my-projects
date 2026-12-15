<div align="center">

<a href="../README.md">
  <img src="./images/docs-banner.svg" alt="Documentation Hub — Sachin9671/my-projects" width="100%" />
</a>

<br />

[Back to Main README](../README.md) · [Projects Guide](./PROJECTS.md) · [Architecture](./ARCHITECTURE.md) · [Deployment](./DEPLOYMENT.md)

</div>

---

## Documentation Map

| Guide | What It Covers | Link |
|:------|:---------------|:----:|
| **Architecture Overview** | Monorepo layout, `src/bus-go/` React + Vite module breakdown, and static project conventions | [Read Guide](./ARCHITECTURE.md) |
| **Projects Guide** | Tech stacks, key features, and local run instructions for all 5 applications in `src/` | [Read Guide](./PROJECTS.md) |
| **Deployment & Local Setup** | Local servers, Vite production builds, CI validation, and GitHub Pages staging | [Read Guide](./DEPLOYMENT.md) |

---

## Common Commands

```bash
# Run repository structure and UTF-8 validation tests
node --test tests/*.test.mjs

# Start BusGo development server (Node.js 18+)
cd src/bus-go && npm install && npm run dev

# Serve all static projects locally
npx serve src
```

> [!TIP]
> Check [`.config/projects.json`](../.config/projects.json) for the machine-readable registry of project slugs, entry points, tech stacks, and GitHub Pages URLs.

---

## Project Governance & Repository Standards

| File | Description | Link |
|:-----|:------------|:----:|
| **Main README** | Project showcase, quick start, and live demo directory | [View](../README.md) |
| **Contributing Guide** | Coding style (`.config/.editorconfig`, `.prettierrc.json`), testing, and PR process | [View](../CONTRIBUTING.md) |
| **Code of Conduct** | Expected community behavior and enforcement guidelines | [View](../CODE_OF_CONDUCT.md) |
| **Changelog** | Release notes following Keep a Changelog & SemVer | [View](../CHANGELOG.md) |
| **License** | MIT open-source license | [View](../LICENSE) |
