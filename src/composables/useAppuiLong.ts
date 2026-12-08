/**
 * Appui long (≈ 0,5 s sans bouger) au doigt, ou clic droit à la souris (PC).
 *   const appui = useAppuiLong()
 *   <button v-on="appui.ecouteurs(() => ouvrirMenu())" @click="appui.clicNormal() && action()">
 * Après un appui long, le « click » qui suit est ignoré.
 */
import { onBeforeUnmount } from 'vue'
import { vibrer } from '@/stores/ui'

const DELAI = 480 // ms
const TOLERANCE = 10 // px

export function useAppuiLong() {
  let minuteur: ReturnType<typeof setTimeout> | undefined
  let depart = { x: 0, y: 0 }
  let declenche = false
  let souris = false

  const annuler = () => clearTimeout(minuteur)
  onBeforeUnmount(annuler)

  function ecouteurs(action: () => void) {
    return {
      pointerdown(e: PointerEvent) {
        souris = e.pointerType === 'mouse'
        // à la souris, le menu s'ouvre au clic droit (pas d'appui long)
        if (souris) return
        declenche = false
        depart = { x: e.clientX, y: e.clientY }
        annuler()
        minuteur = setTimeout(() => {
          declenche = true
          vibrer(18)
          action()
        }, DELAI)
      },
      pointermove(e: PointerEvent) {
        if (Math.hypot(e.clientX - depart.x, e.clientY - depart.y) > TOLERANCE) annuler()
      },
      pointerup: annuler,
      pointercancel: annuler,
      pointerleave: annuler,
      // pas de menu contextuel du navigateur ; clic droit = menu d'options
      contextmenu(e: Event) {
        e.preventDefault()
        if (souris) action()
      },
    }
  }

  /** Vrai si le clic est un appui normal (faux juste après un appui long). */
  function clicNormal(): boolean {
    if (declenche) {
      declenche = false
      return false
    }
    return true
  }

  return { ecouteurs, clicNormal }
}
