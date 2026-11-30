import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('index.html');
const app = read('src/app.js');
const css = read('src/styles.css');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);

test('la interfaz no duplica identificadores y conserva las referencias directas', () => {
  assert.equal(new Set(ids).size, ids.length);
  for (const match of app.matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.includes(match[1]), match[1]);
  for (const name of ['camera','microphone']) for (const end of ['toggle','status']) assert.ok(ids.includes(`${name}-${end}`));
});
test('las pantallas de entrevista y resultados empiezan ocultas', () => {
  for (const id of ['interview','result']) assert.match(html, new RegExp(`<section id="${id}"[^>]*\\bhidden`));
  assert.match(css, /\[hidden\]\s*\{\s*display:\s*none\s*!important/);
});
test('los enlaces de navegación apuntan a elementos existentes', () => {
  for (const match of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(match[1]), match[1]);
});
test('los recursos locales y los iconos del manifiesto están presentes', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  const paths = [...html.matchAll(/(?:src|href)="((?:assets|src)\/[^\"]+|manifest\.webmanifest)"/g)].map(m=>m[1]);
  paths.push(...manifest.icons.map(icon=>icon.src));
  for (const path of paths) assert.ok(existsSync(new URL('../'+path,import.meta.url)), path);
  assert.equal(manifest.start_url, './');
});
test('la versión visible coincide con package.json y existe reducción de movimiento', () => {
  const version = JSON.parse(read('package.json')).version;
  assert.ok(html.includes(`Versión ${version}`));
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test('la preparación empieza oculta y el panel de dispositivos conserva una única instancia', () => {
  assert.match(html, /<section id="setup"[^>]*\bhidden/);
  assert.equal(ids.filter(id => id === 'device-panel').length, 1);
  assert.match(app, /\$\('setup-devices'\)\.append\(\$\('device-panel'\)\)/);
  assert.match(app, /\$\('studio-grid'\)\.append\(\$\('device-panel'\)\)/);
});

test('Insights mantiene los controles de revisión etiquetados y limpia los datos al reiniciar', () => {
  const view = read('src/insights-view.js');
  for (const match of view.matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.includes(match[1]), match[1]);
  for (const name of ['comparison-metric','review-question']) assert.ok(html.includes(`for="${name}"`));
  assert.match(app, /showInsights\(session\)/);
  assert.match(app, /clearInsights\(\)/);
  assert.ok(!view.includes('innerHTML'));
});
