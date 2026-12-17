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

test('showcase portal, projects manifest, and static app invariants are valid', () => {
  const projects = ['bus-go', 'calculator', 'netflix-login', 'nio-ai', 'sports-club'];

  const rootPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(typeof rootPkg.scripts?.test, 'string', 'Root package.json must define a test script');

  const showcaseHtml = fs.readFileSync(path.join(ROOT, 'src', 'index.html'), 'utf8');
  for (const project of projects) {
    assert.equal(
      showcaseHtml.includes(`./${project}/`),
      true,
      `Showcase portal src/index.html must link to ./${project}/`
    );
  }

  const manifest = JSON.parse(
    fs.readFileSync(path.join(ROOT, '.config', 'projects.json'), 'utf8')
  );
  assert.equal(Array.isArray(manifest.projects), true, '.config/projects.json must have projects array');
  const slugs = new Set(manifest.projects.map((p) => p.slug));
  for (const project of projects) {
    assert.equal(slugs.has(project), true, `.config/projects.json missing slug: ${project}`);
  }

  const busGoApp = fs.readFileSync(path.join(ROOT, 'src', 'bus-go', 'src', 'App.jsx'), 'utf8');
  assert.equal(
    busGoApp.includes('basename={import.meta.env.BASE_URL}'),
    true,
    'BusGo BrowserRouter must use basename={import.meta.env.BASE_URL} for Pages subpath support'
  );

  for (const requiredBusGoFile of [
    'tailwind.config.js',
    'postcss.config.js',
    path.join('public', 'bus-icon.svg'),
    path.join('public', 'images', 'meals', 'rajma-chawal.jpg'),
  ]) {
    assert.equal(
      fs.existsSync(path.join(ROOT, 'src', 'bus-go', requiredBusGoFile)),
      true,
      `Missing BusGo config/asset: src/bus-go/${requiredBusGoFile}`
    );
  }

  const busGoData = fs.readFileSync(path.join(ROOT, 'src', 'bus-go', 'src', 'data', 'index.js'), 'utf8');
  assert.equal(
    busGoData.includes("'/images/meals/"),
    false,
    'BusGo meal images must use BASE_URL instead of root-relative /images/meals/ paths'
  );

  assert.equal(
    fs.existsSync(path.join(ROOT, 'src', '404.html')),
    true,
    'Missing src/404.html for GitHub Pages SPA redirect fallback'
  );

  for (const staticProject of ['calculator', 'netflix-login', 'nio-ai', 'sports-club']) {
    for (const file of ['index.html', 'styles.css', 'app.js', 'README.md']) {
      assert.equal(
        fs.existsSync(path.join(ROOT, 'src', staticProject, file)),
        true,
        `Missing modular file src/${staticProject}/${file}`
      );
    }
  }

  assert.equal(fs.existsSync(path.join(ROOT, 'src', 'nio-ai', 'app.py')), true, 'Missing src/nio-ai/app.py');
  assert.equal(
    fs.existsSync(path.join(ROOT, 'src', 'nio-ai', 'requirements.txt')),
    true,
    'Missing src/nio-ai/requirements.txt'
  );

  const calcJs = fs.readFileSync(path.join(ROOT, 'src', 'calculator', 'app.js'), 'utf8');
  assert.equal(calcJs.includes('eval('), false, 'Calculator must not use unsafe eval()');

  const netflixJs = fs.readFileSync(path.join(ROOT, 'src', 'netflix-login', 'app.js'), 'utf8');
  assert.equal(netflixJs.includes('alert('), false, 'Netflix login UI should use inline status, not alert()');
});
