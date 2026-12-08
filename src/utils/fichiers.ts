import { estBureau } from '@/plateforme'

/** Version PC : boîte « Enregistrer sous » de Windows, puis écriture du fichier. */
async function enregistrerSous(blob: Blob, nom: string): Promise<void> {
  const [{ save }, { invoke }] = await Promise.all([import('@tauri-apps/plugin-dialog'), import('@tauri-apps/api/core')])
  const extension = nom.split('.').pop() ?? ''
  const chemin = await save({
    defaultPath: nom,
    filters: extension ? [{ name: extension === 'ged' ? 'GEDCOM' : 'Base SQLite', extensions: [extension] }] : [],
  })
  if (!chemin) throw new DOMException('Enregistrement annulé', 'AbortError')
  await invoke('ecrire_fichier', new Uint8Array(await blob.arrayBuffer()), { headers: { chemin: encodeURIComponent(chemin) } })
}

/** Partage (Android), téléchargement (navigateur) ou « Enregistrer sous » (PC) d'un fichier généré par l'appli. */
export async function partagerOuTelecharger(blob: Blob, nom: string, titre: string): Promise<void> {
  if (estBureau) return enregistrerSous(blob, nom)
  const fichier = new File([blob], nom, { type: blob.type })
  if (navigator.canShare?.({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier], title: titre })
      return
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
  }
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: nom })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/** Nom de fichier sans caractère interdit. */
export function nomFichier(texte: string): string {
  return texte.replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, '_') || 'arbre'
}
