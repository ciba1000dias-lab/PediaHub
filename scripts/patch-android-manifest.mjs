import { readFile, writeFile } from 'node:fs/promises';

const path = new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url);
let xml = await readFile(path, 'utf8');
const permission = 'android.permission.SCHEDULE_EXACT_ALARM';
if (!xml.includes(permission)) {
  const marker = '<application';
  const index = xml.indexOf(marker);
  if (index < 0) throw new Error('No se encontró la etiqueta application en AndroidManifest.xml');
  xml = xml.slice(0, index) + '    <uses-permission android:name="' + permission + '" />\\n' + xml.slice(index);
  await writeFile(path, xml, 'utf8');
  console.log('Permiso de alarmas exactas añadido al manifiesto Android.');
} else {
  console.log('El permiso de alarmas exactas ya estaba declarado.');
}
