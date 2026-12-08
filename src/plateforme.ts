/**
 * Où tourne l'appli : PWA (navigateur, téléphone) ou version PC (fenêtre Tauri).
 * Le même code sert aux deux ; seuls l'accès aux fichiers et la disposition changent.
 */
export const estBureau = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

/** Largeur à partir de laquelle on passe à la disposition « PC » (menu à gauche, 4 générations). */
export const LARGEUR_PC = 1000
