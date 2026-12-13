import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const js = readFileSync(join(root, 'script.js'), 'utf8');
const css = readFileSync(join(root, 'style.css'), 'utf8');

test('one h1', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
});

test('title and description lengths', () => {
  const title = html.match(/<title>([^<]*)<\/title>/)[1];
  assert.ok(title.length >= 30 && title.length <= 60, `title is ${title.length} chars`);
  const desc = html.match(/<meta name="description" content="([^"]*)"/)[1];
  assert.ok(desc.length >= 120 && desc.length <= 160, `description is ${desc.length} chars`);
  assert.match(desc, /concept/i);
});

test('canonical matches og:url', () => {
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)[1];
  const ogUrl = html.match(/<meta property="og:url" content="([^"]*)"/)[1];
  assert.equal(canonical, ogUrl);
  assert.match(html, /<meta property="og:image" content="https:\/\//);
});

test('every img has alt, width and height', () => {
  const imgs = html.match(/<img\b[^>]*>/g) || [];
  assert.ok(imgs.length > 0);
  for (const img of imgs) {
    assert.match(img, /\salt="[^"]*"/, img);
    assert.match(img, /\swidth="\d+"/, img);
    assert.match(img, /\sheight="\d+"/, img);
  }
});

test('every local asset path exists', () => {
  const refs = [...html.matchAll(/(?:src|href)="([^"#:?]+)(?:\?[^"]*)?"/g), ...css.matchAll(/url\("([^"]+)"\)/g)]
    .map((m) => m[1])
    .filter((p) => !p.startsWith('http') && !p.startsWith('mailto'));
  assert.ok(refs.length > 5);
  for (const ref of refs) assert.ok(existsSync(join(root, ref)), `missing ${ref}`);
  for (const m of html.matchAll(/srcset="([^"]+)"/g)) {
    for (const part of m[1].split(',').filter((x) => !x.trim().startsWith('http'))) assert.ok(existsSync(join(root, part.trim().split(' ')[0])), `missing ${part}`);
  }
});

test('no placeholder text or invented contacts', () => {
  const visible = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ');
  assert.doesNotMatch(visible, /TODO|lorem|\[X\]/i);
  assert.doesNotMatch(visible, /\+?\d[\d\s-]{8,}\d/, 'phone-like number in HTML');
  assert.doesNotMatch(visible, /[\w.]+@[\w-]+\.\w+/, 'email address in HTML');
  assert.doesNotMatch(visible, /review|testimonial|★|rating/i);
});

test('CONFIG holds the Compass Digital contacts from the registry, nothing invented', () => {
  const block = js.match(/const CONFIG = \{([\s\S]*?)\};/)[1];
  const values = Object.fromEntries([...block.matchAll(/(\w+):\s*'([^']*)'/g)].map((m) => [m[1], m[2]]));
  assert.deepEqual(values, {
    whatsapp: '94763651998',
    whatsappLabel: '+94 76 365 1998',
    email: 'info@compassdigital.space',
    phone: '+94 76 365 1998',
    address: 'Colombo, Sri Lanka',
    instagram: ''
  });
});

test('JSON-LD parses and says it is a concept', () => {
  const raw = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const data = JSON.parse(raw);
  const org = data['@graph'].find((n) => n['@type'] === 'Organization');
  assert.match(org.description, /fictional/i);
  assert.equal(JSON.stringify(data).match(/aggregateRating|review|telephone|address/i), null);
});

test('the scene is a walk through five real Unsplash photos, credited, and reduced motion skips the easing', () => {
  const layers = html.match(/<div class="layer layer-\w+"/g) || [];
  assert.equal(layers.length, 5);
  const photos = [...html.matchAll(/<img src="(https:\/\/images\.unsplash\.com\/photo-[\w-]+)\?/g)].map((m) => m[1]);
  assert.equal(new Set(photos).size, 5, 'five different photos');
  for (const who of ['@kikikirke', '@duke91', '@rosemarymedia', '@tommasoubezio', '@clarktai']) {
    assert.match(html, new RegExp(`unsplash\\.com/${who}\\?`), `credit for ${who}`);
  }
  assert.match(html, /Unsplash stock of other places/);
  assert.doesNotMatch(html + css, /kottamba-cove|scene-img|3D render/);
  assert.match(js, /const LAYERS = \[/);
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(js, /if \(reduceMotion\) \{ current = target; draw\(\); return; \}/);
});
