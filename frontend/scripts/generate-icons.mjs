// Genera los íconos del manifiesto PWA desde los SVG de scripts/icons/.
// Corre con `npm run icons` (requiere sharp como devDependency).
import { copyFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const base = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url))

const outputs = [
  ['scripts/icons/icon.svg', 192, 'public/icon-192.png'],
  ['scripts/icons/icon.svg', 512, 'public/icon-512.png'],
  ['scripts/icons/icon.svg', 180, 'public/apple-touch-icon.png'],
  ['scripts/icons/icon-maskable.svg', 512, 'public/icon-maskable-512.png'],
]

for (const [source, size, target] of outputs) {
  await sharp(base(source))
    .resize(size, size)
    .png()
    .toFile(base(target))
  console.log(`ok ${target} (${size}x${size})`)
}

await copyFile(base('scripts/icons/icon.svg'), base('public/favicon.svg'))
console.log('ok public/favicon.svg')
