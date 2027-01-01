import { mkdir, copyFile, readFile } from 'node:fs/promises';
import vm from 'node:vm';
import sharp from 'sharp';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const outDir = fileURLToPath(new URL('../www', import.meta.url));
const assetsDir = fileURLToPath(new URL('../assets', import.meta.url));
const source = await readFile(new URL('../index.html', import.meta.url), 'utf8');

// Compile every inline script without executing it. This catches syntax errors before packaging.
const scripts = [...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
if (!scripts.length) throw new Error('No se encontraron scripts en index.html');
scripts.forEach((match, index) => {
  if (match[1].trim()) new vm.Script(match[1], { filename: `index.inline-${index + 1}.js` });
});

await mkdir(outDir, { recursive: true });
await mkdir(assetsDir, { recursive: true });

for (const file of ['index.html', 'manifest.json', 'sw.js', 'logo-hpjrm-original.jpg']) {
  await copyFile(new URL('../' + file, import.meta.url), new URL('../www/' + file, import.meta.url));
}

// Los iconos se generan a partir del emblema institucional original, sin redibujarlo.
const logo = fileURLToPath(new URL('../logo-hpjrm-original.jpg', import.meta.url));
const background = { r: 11, g: 61, b: 145, alpha: 1 };
for (const size of [192, 512]) {
  await sharp(logo,{failOn:'none'}).resize(size, size, { fit: 'contain', background }).png()
    .toFile(fileURLToPath(new URL(`../www/app-icon-${size}.png`, import.meta.url)));
}
await sharp(logo,{failOn:'none'}).resize(1024, 1024, { fit: 'contain', background }).png()
  .toFile(fileURLToPath(new URL('../assets/icon-only.png', import.meta.url)));
await sharp(logo,{failOn:'none'}).resize(2732, 2732, { fit: 'contain', background }).png()
  .toFile(fileURLToPath(new URL('../assets/splash.png', import.meta.url)));

await build({
  entryPoints: [fileURLToPath(new URL('../native-bridge-entry.js', import.meta.url))],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: ['es2020'],
  outfile: fileURLToPath(new URL('../www/native-bridge.js', import.meta.url))
});

console.log(`PediaHub preparado: ${scripts.length} bloques JavaScript compilados y recursos locales copiados.`);
