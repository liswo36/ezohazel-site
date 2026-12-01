// ページの中に書いた <style>・<script> のハッシュが、_headers の Content-Security-Policy に入っているか（入っていないと、本番で見た目・動きが止められる）
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('..', import.meta.url);
const csp = readFileSync(new URL('_headers', root), 'utf8').split('\n').find((l) => l.includes('Content-Security-Policy:')) ?? '';
const part = (name) => (csp.split(';').map((s) => s.trim()).find((s) => s.startsWith(name + ' ')) ?? '');
const hash = (text) => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;

for (const f of readdirSync(root).filter((n) => n.endsWith('.html'))) {
  test(`${f}：ページの中のスタイル・スクリプトが、CSP で許可されている`, () => {
    const html = readFileSync(new URL(f, root), 'utf8');
    for (const [tag, dir] of [['style', 'style-src'], ['script', 'script-src']]) {
      for (const m of html.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'g'))) assert.ok(part(dir).includes(hash(m[1])), `${f} の <${tag}> のハッシュ ${hash(m[1])} が、_headers の ${dir} にない`);
    }
    assert.equal(/\sstyle="/.test(html), false, `${f}：タグの style="…" は CSP で止められる`);
    assert.equal(/\son[a-z]+="/.test(html), false, `${f}：タグの onclick="…" などは CSP で止められる`);
  });
}
