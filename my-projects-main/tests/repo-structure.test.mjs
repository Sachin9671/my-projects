import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

test('required open-source root files and directories exist', () => {
  const requiredPaths = [
    '.github/ISSUE_TEMPLATE/bug_report.md',
    '.github/ISSUE_TEMPLATE/feature_request.md',
    '.github/PULL_REQUEST_TEMPLATE.md',
    '.github/workflows/ci.yml',
    '.github/workflows/pages.yml',
    '.config/.editorconfig',
    '.config/.prettierrc.json',
    '.config/projects.json',
    'docs/README.md',
    'docs/ARCHITECTURE.md',
    'docs/PROJECTS.md',
    'docs/DEPLOYMENT.md',
    'src',
    'tests',
    '.gitignore',
    'CHANGELOG.md',
    'CODE_OF_CONDUCT.md',
    'CONTRIBUTING.md',
    'LICENSE',
    'README.md',
  ];

  for (const rel of requiredPaths) {
    assert.equal(fs.existsSync(path.join(ROOT, rel)), true, `Missing required path: ${rel}`);
  }
});

test('all five projects live inside src/ with valid entry points', () => {
  const projects = ['bus-go', 'calculator', 'netflix-login', 'nio-ai', 'sports-club'];

  for (const project of projects) {
    assert.equal(
      fs.existsSync(path.join(ROOT, project)),
      false,
      `Project "${project}" must be inside src/, not repository root`
    );
    assert.equal(
      fs.existsSync(path.join(ROOT, 'src', project, 'index.html')),
      true,
      `Missing entry file: src/${project}/index.html`
    );
  }
});

test('bus-go does not keep a prebuilt assets folder and uses Vite src entry', () => {
  const assetsDir = path.join(ROOT, 'src', 'bus-go', 'assets');
  assert.equal(fs.existsSync(assetsDir), false, 'src/bus-go/assets folder must not exist');

  const indexHtml = fs.readFileSync(path.join(ROOT, 'src', 'bus-go', 'index.html'), 'utf8');
  assert.equal(indexHtml.includes('./assets/'), false, 'bus-go/index.html must not reference ./assets/');
  assert.equal(indexHtml.includes('/src/main.jsx'), true, 'bus-go/index.html must reference /src/main.jsx');
});
