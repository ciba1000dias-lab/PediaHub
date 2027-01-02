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

// Icono de aplicación sobrio. El emblema institucional original se conserva sin modificar
// dentro de la aplicación y en los documentos; no se fuerza su conversión si el JPEG está truncado.
const iconSvg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" rx="176" fill="#0b3d91"/>
  <rect x="68" y="68" width="888" height="888" rx="128" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width="18"/>
  <text x="512" y="480" text-anchor="middle" font-family="Arial, sans-serif" font-size="184" font-weight="700" letter-spacing="2" fill="#ffffff">HPJRM</text>
  <path d="M250 565H774" stroke="#ffffff" stroke-opacity=".72" stroke-width="12" stroke-linecap="round"/>
  <text x="512" y="680" text-anchor="middle" font-family="Arial, sans-serif" font-size="68" font-weight="600" letter-spacing="8" fill="#ffffff">PEDIATRÍA</text>
</svg>`);
const background = { r: 11, g: 61, b: 145, alpha: 1 };
for (const size of [192, 512]) {
  await sharp(iconSvg).resize(size, size).png()
    .toFile(fileURLToPath(new URL(`../www/app-icon-${size}.png`, import.meta.url)));
}
await sharp(iconSvg).resize(1024, 1024).png()
  .toFile(fileURLToPath(new URL('../assets/icon-only.png', import.meta.url)));
await sharp(iconSvg).resize(2732, 2732, { fit: 'contain', background }).png()
  .toFile(fileURLToPath(new URL('../assets/splash.png', import.meta.url)));

await build({
  entryPoints: [fileURLToPath(new URL('../vault-crypto-entry.js', import.meta.url))],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: ['es2022'],
  outfile: fileURLToPath(new URL('../www/vault-crypto.js', import.meta.url))
});

await build({
  entryPoints: [fileURLToPath(new URL('../native-bridge-entry.js', import.meta.url))],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: ['es2020'],
  outfile: fileURLToPath(new URL('../www/native-bridge.js', import.meta.url))
});

console.log(`PediaHub preparado: ${scripts.length} bloques JavaScript compilados y recursos locales copiados.`);
