import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { buildRelease, creditsText, readZipEntries } from '../tools/remix/build-release.mjs';
import { VENDOR_OR_MODEL_RE } from '../tools/remix/lib.mjs';

const TEST_COMMIT = '0123456789abcdef0123456789abcdef01234567';

const PUBLIC_RULES_RE =
  /!|\b(?:tokens?|Sokoban|Neon|Astra|OpenAI|Anthropic|Google DeepMind|DeepMind|Gemini|Claude|GPT(?:-?\d+)?|ChatGPT|Grok|Codex|OpenRouter|Kimi|Moonshot|DeepSeek|E2B|Fable|Sonnet|Opus|money|cash|prizes?|rewards?|pay(?:s|ing|ment[s]?|out[s]?)?|paid|bount(?:y|ies)|revenue.share|partners?(?:hips?|ed|ing)?|waves?|fuel(?:ed|ing|s)?|critics?|thresholds?|hosted machines?|build machines?)\b/i;

const MONEY_OR_TOKEN_RE =
  /\b(?:tokens?|money|cash|prizes?|rewards?|paid|bount(?:y|ies)|revenue.share)\b/i;

test('buildRelease packs deterministic exoplanet-atlas zip with catalog, exports, thumbs, CREDITS.txt, and valid CRCs', async (t) => {
  const root = process.cwd();
  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'exoplanet-release-test-'));
  t.after(() => fs.rmSync(tmpOut, { recursive: true, force: true }));

  const { zipPath, catalog } = await buildRelease({
    root,
    outDir: tmpOut,
    commit: TEST_COMMIT,
    creditsPath: path.join(root, 'desk/credits.json')
  });

  const expectedPrefix = 'exoplanet-atlas-0123456789ab/';
  assert.equal(path.basename(zipPath), 'exoplanet-atlas-0123456789ab.zip');
  assert.ok(fs.existsSync(zipPath), 'release zip must exist');

  const zipBuf = fs.readFileSync(zipPath);
  const entries = readZipEntries(zipBuf);
  const entryNames = entries.map((e) => e.name);

  for (const name of entryNames) {
    assert.ok(name.startsWith(expectedPrefix), `entry "${name}" must live inside ${expectedPrefix}`);
  }

  for (const req of [
    'catalog.json',
    'CREDITS.txt',
    'use.txt',
    'LICENSE',
    'LICENSE-ASSETS',
    'data.ndjson',
    'data.csv',
    'datapackage.json'
  ]) {
    assert.ok(entryNames.includes(`${expectedPrefix}${req}`), `missing ${req} in release zip`);
  }

  const catalogEntry = entries.find((e) => e.name === `${expectedPrefix}catalog.json`);
  const packedCatalog = JSON.parse(catalogEntry.data.toString('utf8'));
  assert.equal(packedCatalog.schema, 'loopfunder-data-catalog-v1');
  assert.equal(packedCatalog.counts.records, 30);
  assert.equal(packedCatalog.counts.slots, 30);
  assert.ok(packedCatalog.exports.datapackage, 'exports.datapackage must be present');

  for (const rec of packedCatalog.records) {
    assert.equal(rec.maker, '~atlas-curator');
    assert.equal(rec.licence, 'CC0-1.0');
    assert.ok(entryNames.includes(`${expectedPrefix}${rec.files.json.path}`), `missing ${rec.files.json.path}`);
    assert.ok(entryNames.includes(`${expectedPrefix}thumbs/${rec.id}.svg`), `missing thumbs/${rec.id}.svg`);
  }

  const ndjsonLines = entries.find((e) => e.name === `${expectedPrefix}data.ndjson`).data.toString('utf8').trim().split('\n');
  assert.equal(ndjsonLines.length, 30);

  const csvHeader = entries.find((e) => e.name === `${expectedPrefix}data.csv`).data.toString('utf8').split('\n')[0].split(',');
  assert.ok(csvHeader.includes('planet_name'));
  assert.ok(csvHeader.includes('distance_pc'));

  const creditsEntry = entries.find((e) => e.name === `${expectedPrefix}CREDITS.txt`).data.toString('utf8');
  assert.equal(creditsEntry, creditsText(catalog, catalog.licence.credit_line));
  assert.match(creditsEntry, /~atlas-curator/);
  assert.doesNotMatch(creditsEntry, PUBLIC_RULES_RE);
  assert.doesNotMatch(creditsEntry, VENDOR_OR_MODEL_RE);

  const catalogJsonStr = JSON.stringify(packedCatalog);
  assert.doesNotMatch(catalogJsonStr, PUBLIC_RULES_RE);
  assert.doesNotMatch(catalogJsonStr, VENDOR_OR_MODEL_RE);
});

test('GitHub workflows enforce persist-credentials: false, finite timeout-minutes, and zero ${{ }} in run blocks', () => {
  for (const wf of ['main.yml', 'desk-check.yml', 'release.yml']) {
    const yml = fs.readFileSync(path.resolve('.github/workflows', wf), 'utf8');
    assert.match(yml, /persist-credentials:\s*false/, `${wf} missing persist-credentials: false`);
    assert.match(yml, /timeout-minutes:\s*[1-9][0-9]*/, `${wf} missing timeout-minutes`);

    const lines = yml.split('\n');
    let inRun = false;
    let runIndent = 0;
    for (const line of lines) {
      const runMatch = /^(\s*)run:\s*\|?/.exec(line);
      if (runMatch) {
        inRun = true;
        runIndent = runMatch[1].length;
        if (line.includes('${{')) {
          assert.fail(`${wf}: disallowed expression interpolation on run line: ${line}`);
        }
        continue;
      }
      if (inRun) {
        if (line.trim() === '') continue;
        const indent = /^(\s*)/.exec(line)[1].length;
        if (indent <= runIndent) {
          inRun = false;
        } else if (line.includes('${{')) {
          assert.fail(`${wf}: disallowed expression interpolation inside run block: ${line}`);
        }
      }
    }
  }
});

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

test('all repo public text, data, desk, viewer, and tools pass PUBLIC_RULES, VENDOR_OR_MODEL_RE, token, and money checks', () => {
  const proseFiles = [
    path.resolve('use.txt'),
    path.resolve('README.md'),
    path.resolve('datapackage.json'),
    ...walkFiles(path.resolve('data')).filter((p) => !p.endsWith('.gitkeep')),
    ...walkFiles(path.resolve('desk')),
    ...walkFiles(path.resolve('thumbs')).filter((p) => p.endsWith('.svg'))
  ];

  for (const file of proseFiles) {
    const content = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(content, PUBLIC_RULES_RE, `${file} matched PUBLIC_RULES`);
    assert.doesNotMatch(content, VENDOR_OR_MODEL_RE, `${file} matched VENDOR_OR_MODEL_RE`);
  }

  // index.html visible markup and metadata (excluding <!doctype html>)
  const html = fs.readFileSync(path.resolve('index.html'), 'utf8').replace(/^<!doctype html>/i, '');
  assert.doesNotMatch(html, PUBLIC_RULES_RE, 'index.html matched PUBLIC_RULES');
  assert.doesNotMatch(html, VENDOR_OR_MODEL_RE, 'index.html matched VENDOR_OR_MODEL_RE');

  // src/ and tools/ source files (ignoring tools/remix/lib.mjs & tools/desk-check/exoplanet-item.mjs regex declarations, and JS ! operators)
  const codeFiles = [
    ...walkFiles(path.resolve('src')),
    ...walkFiles(path.resolve('tools')).filter(
      (p) => !p.endsWith('tools/remix/lib.mjs') && !p.endsWith('tools/desk-check/exoplanet-item.mjs')
    )
  ];

  for (const file of codeFiles) {
    const content = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(content, VENDOR_OR_MODEL_RE, `${file} matched VENDOR_OR_MODEL_RE`);
    assert.doesNotMatch(content, MONEY_OR_TOKEN_RE, `${file} matched token/money rule`);
  }
});
