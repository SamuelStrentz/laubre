// Après « tauri build » : copie l'installeur dans livrables/ sous le nom Laubre-<version>-setup.exe
// et retire l'ancien (on ne garde que la dernière version de chaque type).
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'

const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const dossierNsis = join('src-tauri', 'target', 'release', 'bundle', 'nsis')
const installeur = existsSync(dossierNsis) && readdirSync(dossierNsis).find((f) => f.includes(version) && f.endsWith('-setup.exe'))
if (!installeur) {
  console.error(`Installeur ${version} introuvable dans ${dossierNsis}`)
  process.exit(1)
}

mkdirSync('livrables', { recursive: true })
for (const f of readdirSync('livrables')) if (f.toLowerCase().endsWith('.exe')) rmSync(join('livrables', f))
const cible = join('livrables', `Laubre-${version}-setup.exe`)
copyFileSync(join(dossierNsis, installeur), cible)
console.log(`${cible} (${(statSync(cible).size / 1024 / 1024).toFixed(1)} Mo)`)
