import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const TEXT_EXTENSIONS = new Set(['.js', '.jsx', '.html', '.css', '.json', '.md', '.svg', '.yml', '.yaml', '.mjs']);

function walkFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (TEXT_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      results.push(full);
    }
  }
  return results;
}

test('all text files are clean UTF-8 without BOM or mojibake', () => {
  const files = walkFiles(ROOT);
  assert.ok(files.length > 0, 'Expected text files to inspect');

  const mojibakeMarkers = ['\u00e2\u2020\u2019', '\u00e2\u201a\u00b9', '\ufffd'];

  for (const file of files) {
    const buf = fs.readFileSync(file);
    const hasBom = buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf;
    assert.equal(hasBom, false, `Unexpected UTF-8 BOM in ${path.relative(ROOT, file)}`);

    const text = buf.toString('utf8');
    for (const marker of mojibakeMarkers) {
      assert.equal(
        text.includes(marker),
        false,
        `Found encoding corruption marker in ${path.relative(ROOT, file)}`
      );
    }
  }
});

test('src/bus-go has replaced all rupee and right-arrow symbols with Rs. and to', () => {
  const busGoDir = path.join(ROOT, 'src', 'bus-go');
  const files = walkFiles(busGoDir);

  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    const rel = path.relative(ROOT, file);
    assert.equal(text.includes('\u20b9'), false, `Found rupee symbol in ${rel}`);
    assert.equal(text.includes('\u2192'), false, `Found arrow symbol in ${rel}`);
  }
});

test('bus-go formatCurrency outputs Rs. instead of rupee sign', () => {
  const utilsSource = fs.readFileSync(path.join(ROOT, 'src', 'bus-go', 'src', 'utils', 'index.js'), 'utf8');
  assert.equal(utilsSource.includes('Rs.'), true, 'formatCurrency should use Rs. prefix');
  assert.equal(utilsSource.includes("currency: 'INR'"), false, 'formatCurrency must not emit INR symbol');
});
