// scripts/optimizar-sprites.mjs
// Uso:
//   npm install -D sharp
//   node scripts/optimizar-sprites.mjs
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const DIR_SPRITES = path.resolve('public/sprites');
const DIR_BACKUP = path.resolve('_backup_sprites');
const UMBRAL_BYTES = 140 * 1024; // Salta imágenes ya ligeras (< 140 KB)

function listarPNGs(dir) {
  if (!fs.existsSync(dir)) return [];
  const resultados = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) resultados.push(...listarPNGs(full));
    else if (entry.isFile() && /\.png$/i.test(entry.name)) resultados.push(full);
  }
  return resultados;
}

function esSpriteSheet(relPath) {
  const norm = relPath.replace(/\\/g, '/').toLowerCase();
  if (norm.includes('muebles/bebedero.png')) return true;
  if (norm.startsWith('muebles/') || norm.startsWith('props/')) return false;
  return true; // personajes, animales y lupislupis son hojas 4x2
}

async function optimizarArchivo(rutaAbs) {
  const rel = path.relative(DIR_SPRITES, rutaAbs);
  const pesoAntes = fs.statSync(rutaAbs).size;
  if (pesoAntes <= UMBRAL_BYTES) return { rel, saltado: true, antes: pesoAntes, despues: pesoAntes };

  // Respaldo del original solo la primera vez
  const rutaBackup = path.join(DIR_BACKUP, rel);
  if (!fs.existsSync(rutaBackup)) {
    fs.mkdirSync(path.dirname(rutaBackup), { recursive: true });
    fs.copyFileSync(rutaAbs, rutaBackup);
  }

  const maxAncho = esSpriteSheet(rel) ? 1024 : 256;
  const meta = await sharp(rutaAbs).metadata();
  const anchoObjetivo = meta.width && meta.width > maxAncho ? maxAncho : meta.width;

  const buffer = await sharp(rutaAbs)
    .resize({ width: anchoObjetivo, withoutEnlargement: true })
    .png({ palette: true, quality: 90, compressionLevel: 9, effort: 10 })
    .toBuffer();

  if (buffer.length < pesoAntes) {
    fs.writeFileSync(rutaAbs, buffer);
    return { rel, saltado: false, antes: pesoAntes, despues: buffer.length };
  }
  return { rel, saltado: true, antes: pesoAntes, despues: pesoAntes };
}

async function main() {
  const archivos = listarPNGs(DIR_SPRITES);
  if (archivos.length === 0) {
    console.log('No se encontraron PNG en public/sprites.');
    return;
  }

  let totalAntes = 0;
  let totalDespues = 0;
  let optimizados = 0;

  for (const archivo of archivos) {
    const res = await optimizarArchivo(archivo);
    totalAntes += res.antes;
    totalDespues += res.despues;
    if (!res.saltado) {
      optimizados++;
      const kbA = (res.antes / 1024).toFixed(0);
      const kbD = (res.despues / 1024).toFixed(0);
      console.log(`✓ ${res.rel}: ${kbA} KB → ${kbD} KB`);
    }
  }

  const mbA = (totalAntes / (1024 * 1024)).toFixed(2);
  const mbD = (totalDespues / (1024 * 1024)).toFixed(2);
  console.log(`\nListo: ${optimizados}/${archivos.length} imágenes optimizadas (${mbA} MB → ${mbD} MB).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});