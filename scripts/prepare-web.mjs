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

// Identidad visual: se intenta usar el emblema institucional original sin alterarlo.
const logoPath = fileURLToPath(new URL('../logo-hpjrm-original.jpg', import.meta.url));
try {
  for (const size of [192, 512]) {
    const inset = Math.round(size * 0.12);
    const logo = await sharp(logoPath, { failOn: 'none' }).resize(size - inset * 2, size - inset * 2, {
      fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 }
    }).png().toBuffer();
    await sharp({ create: { width: size, height: size, channels: 4, background: { r: 11, g: 61, b: 145, alpha: 1 } } })
      .composite([{ input: logo, gravity: 'centre' }]).png()
      .toFile(fileURLToPath(new URL(`../www/app-icon-${size}.png`, import.meta.url)));
  }
  const splashLogo = await sharp(logoPath, { failOn: 'none' }).resize(1250, 1250, {
    fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 }
  }).png().toBuffer();
  await sharp({ create: { width: 2732, height: 2732, channels: 4, background: { r: 11, g: 61, b: 145, alpha: 1 } } })
    .composite([{ input: splashLogo, gravity: 'centre' }]).png()
    .toFile(fileURLToPath(new URL('../assets/splash.png', import.meta.url)));
  const iconLogo = await sharp(logoPath, { failOn: 'none' }).resize(1024, 1024, {
    fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 }
  }).png().toBuffer();
  await sharp({ create: { width: 1024, height: 1024, channels: 4, background: { r: 11, g: 61, b: 145, alpha: 1 } } })
    .composite([{ input: iconLogo, gravity: 'centre' }]).png()
    .toFile(fileURLToPath(new URL('../assets/icon-only.png', import.meta.url)));
} catch (error) {
  throw new Error(`No se pudo generar el icono institucional desde logo-hpjrm-original.jpg. El build se detiene para no publicar un icono distinto del emblema del hospital. Detalle: ${error.message}`);
}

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

console.log(`HPJRM · Servicio de Pediatría preparado: ${scripts.length} bloques JavaScript compilados y recursos locales copiados.`);
