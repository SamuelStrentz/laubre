/**
 * Disposition « PC » : toujours dans la version PC, et dans le navigateur
 * dès que la fenêtre est assez large (PWA ouverte sur un ordinateur).
 */
import { ref } from 'vue'
import { estBureau, LARGEUR_PC } from '@/plateforme'

const requete = typeof window !== 'undefined' ? window.matchMedia(`(min-width: ${LARGEUR_PC}px)`) : null
const large = ref(estBureau || !!requete?.matches)
requete?.addEventListener('change', (e) => (large.value = estBureau || e.matches))

export const useDisposition = () => ({ large })
