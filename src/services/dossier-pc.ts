/**
 * Dossier local de la version PC (Tauri) : même rôle et mêmes fonctions que
 * dossier-local.ts, mais avec un vrai chemin Windows (ex. Documents\Laubre).
 * Les arbres sont dans <dossier>\db\<nom>.db, comme sur le téléphone :
 * le logiciel Python et DB Browser for SQLite ouvrent directement ces fichiers.
 */
import { invoke } from '@tauri-apps/api/core'
import { documentDir } from '@tauri-apps/api/path'
import { open } from '@tauri-apps/plugin-dialog'
import { nomPropre, type EtatDossier, type FichierDossier } from './dossier-local'

export { nomPropre }

const CLE = 'laubre.pc.dossier'
let racine: string | null = null

export const dossierSupporte = (): boolean => true

function memoriser(chemin: string | null) {
  try {
    if (chemin) localStorage.setItem(CLE, chemin)
    else localStorage.removeItem(CLE)
  } catch {
    /* sans importance */
  }
}

export async function chargerDossier(): Promise<EtatDossier> {
  try {
    racine = localStorage.getItem(CLE)
  } catch {
    racine = null
  }
  return etat()
}

/** Un dossier disparu (clé USB débranchée, dossier renommé) redemande un choix. */
export async function etat(): Promise<EtatDossier> {
  if (!racine) return 'aucun'
  return (await invoke<boolean>('dossier_existe', { dossier: racine })) ? 'pret' : 'aucun'
}

export const nomDossier = (): string | null => racine

export async function choisirDossier(): Promise<EtatDossier> {
  let depart: string | undefined
  try {
    depart = racine ?? (await documentDir())
  } catch {
    depart = undefined
  }
  const choix = await open({ directory: true, multiple: false, defaultPath: depart, title: 'Dossier de Laubre' })
  if (typeof choix !== 'string') throw new DOMException('Choix annulé', 'AbortError')
  await invoke('lister_bases', { dossier: choix }) // crée le sous-dossier « db » et vérifie l'accès
  racine = choix
  memoriser(choix)
  return etat()
}

export const autoriser = (): Promise<EtatDossier> => etat()

export async function oublierDossier(): Promise<void> {
  racine = null
  memoriser(null)
}

function dossier(): string {
  if (!racine) throw new Error("Aucun dossier local n'est choisi.")
  return racine
}

export async function listerFichiers(): Promise<FichierDossier[]> {
  const liste = await invoke<FichierDossier[]>('lister_bases', { dossier: dossier() })
  return liste.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
}

export async function infoFichier(nomBase: string): Promise<FichierDossier | null> {
  try {
    return await invoke<FichierDossier | null>('info_base', { dossier: dossier(), nom: nomPropre(nomBase) })
  } catch {
    return null
  }
}

export async function lireFichier(nomBase: string): Promise<Uint8Array> {
  return new Uint8Array(await invoke<ArrayBuffer>('lire_base', { dossier: dossier(), nom: nomPropre(nomBase) }))
}

export async function ecrireFichier(nomBase: string, octets: Uint8Array): Promise<number> {
  return invoke<number>('ecrire_base', octets, {
    headers: { dossier: encodeURIComponent(dossier()), nom: encodeURIComponent(nomPropre(nomBase)) },
  })
}

export async function supprimerFichier(nomBase: string): Promise<void> {
  await invoke('supprimer_base', { dossier: dossier(), nom: nomPropre(nomBase) })
}
