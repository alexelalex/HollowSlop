import { build } from 'esbuild';
import { readFile, writeFile, watch } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const testMode = process.argv.includes('--test');
async function bundle() {
  const output = await build({
    entryPoints: ['src/main.js'],
    bundle: true,
    format: 'iife',
    write: false,
    target: 'es2021',
    loader: { '.webp': 'dataurl' },
    minify: true,
    legalComments: 'inline',
    define: { __HARNESS__: String(testMode) },
  });
  let css = await readFile('src/style.css', 'utf8');
  let licenses = '';
  for (const pkg of ['three', '@fontsource/cinzel', '@fontsource/cormorant-garamond']) {
    licenses += (await readFile('node_modules/' + pkg + '/LICENSE', 'utf8')) + '\n';
  }
  for (const [key, name, weight] of [
    ['cinzel', 'cinzel', 400],
    ['cormorant', 'cormorant-garamond', 600],
  ]) {
    const bytes = await readFile(
      'node_modules/@fontsource/' + name + '/files/' + name + '-latin-' + weight + '-normal.woff2',
    );
    css = css.replace('@' + key, 'data:font/woff2;base64,' + bytes.toString('base64'));
  }
  const html = (await readFile('src/shell.html', 'utf8'))
    .replace('/* STYLE */', () => css)
    .replace('/* SCRIPT */', () => output.outputFiles[0].text);
  const file = testMode ? 'test/run.html' : 'index.html';
  await writeFile(file, html + '\n<!--\n' + licenses.replaceAll('--', '—') + '-->\n');
  console.log('Built ' + file);
}
await bundle();
if (process.argv.includes('--open')) {
  const url = pathToFileURL(resolve('index.html')).href;
  if (process.platform === 'win32') execFile('cmd', ['/c', 'start', '', url]);
  else execFile(process.platform === 'darwin' ? 'open' : 'xdg-open', [url]);
}
if (process.argv.includes('--watch'))
  for await (const event of watch('src')) {
    try {
      await bundle();
    } catch (error) {
      console.error(error);
    }
  }
