/** 「自分で分析する」（北海道版）の案内が、配るファイルと食い違っていないか */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { CHAT_SERVICES, DOWNLOADS, EXAMPLE_KAN, EXAMPLE_LINK, EXAMPLE_SERIES, PROMPT, PROMPT_TEXT, README_FILE, buildPromptText } from '../app/analyze/content';

function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = '', quoted = false;
  for (let i = text.charCodeAt(0) === 0xfeff ? 1 : 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
const read = (file: string) => readFileSync(`public/downloads/hokkaido/${file}`, 'utf8');

test('依頼文は3行で、書き換えても形が崩れず、空なら例の質問に戻る', () => {
  assert.deepEqual(PROMPT_TEXT.split('\n'), [PROMPT.before, PROMPT.label + PROMPT.question, PROMPT.after]);
  assert.equal(buildPromptText('基金は\r\n  いくら？').split('\n')[1], `${PROMPT.label}基金は いくら？`);
  assert.equal(buildPromptText('  \n '), PROMPT_TEXT);
  assert.ok(PROMPT.before.includes(README_FILE));
});

test('配るファイルの一覧・行数・説明が実物と一致する', () => {
  assert.deepEqual(readdirSync('public/downloads/hokkaido').sort(), [...DOWNLOADS.map(d => d.file), README_FILE].sort());
  const readme = read(README_FILE);
  for (const d of DOWNLOADS) {
    assert.equal(parseCsv(read(d.file)).length - 1, d.rows, d.file);
    assert.ok(readme.includes(d.file) && readme.includes(`${d.rows.toLocaleString('ja-JP')}行`), d.file);
  }
});

test('配る CSV が元データと照合できる', () => {
  const out = execFileSync(process.execPath, ['scripts/hokkaido/generate-hokkaido-csv.mjs', '--check'], { encoding: 'utf8' });
  assert.equal(out.match(/照合OK/g)?.length, DOWNLOADS.length + 1);
});

test('答えの例の数字は、配る CSV を集計した値と同じ', () => {
  const rows = parseCsv(read('yosan_kou_3nen.csv')).slice(1).filter(r => r[2] === '一般会計' && r[3] === '歳出' && r[4] === EXAMPLE_KAN);
  for (const s of EXAMPLE_SERIES) {
    const own = rows.filter(r => r[0] === String(s.year));
    assert.equal(own.reduce((t, r) => t + Number(r[6]), 0), s.thousandYen);
    assert.equal(own.length, 13);
    assert.equal(s.label, `${Math.round(s.thousandYen / 100_000).toLocaleString('ja-JP')}億`);
    assert.deepEqual([...own].sort((a, b) => Number(b[6]) - Number(a[6])).slice(0, 3).map(r => r[5]), ['国保医療費', '高齢者保健福祉費', '障がい者保健福祉費']);
  }
  assert.equal(rows.find(r => r[0] === '2026' && r[5] === '国保医療費')?.[6], '125131916');
  assert.ok(decodeURIComponent(EXAMPLE_LINK).endsWith('sel=kan-一般会計|保健福祉費'));
});

test('依頼文を外部の URL に入れない（ファイルを付ける前に送信されるのを防ぐ）', () => {
  for (const s of CHAT_SERVICES) assert.equal(new URL(s.url).search, '');
});
