import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { registerSW } from 'virtual:pwa-register'
import '@fontsource/fraunces/500.css'
import App from './App.vue'
import { router } from './router'
import { estBureau } from './plateforme'
import './styles/main.css'

// L'invitation à installer arrive tôt : on la garde pour le bouton du Profil
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  ;(window as unknown as { __invite?: Event }).__invite = e
})

if (estBureau) preparerBureau()

// Clavier (PC) : Échap ferme la fiche ou le menu d'options, comme le bouton retour d'Android
document.addEventListener('keydown', (e) => {
  const etat = history.state as { fiche?: boolean; options?: boolean } | null
  if (e.key === 'Escape' && (etat?.fiche || etat?.options)) history.back()
})

createApp(App).use(createPinia()).use(router).mount('#app')

// Service worker (PWA seulement) : appli disponible hors ligne et mise à jour automatique
if (!estBureau) registerSW({ immediate: true })

/** Version PC : liens ouverts dans le navigateur, pas de menu « Actualiser / Inspecter ». */
function preparerBureau() {
  document.documentElement.classList.add('bureau')

  document.addEventListener('click', async (e) => {
    const lien = (e.target as HTMLElement).closest?.('a[href^="http"]') as HTMLAnchorElement | null
    if (!lien) return
    e.preventDefault()
    const { openUrl } = await import('@tauri-apps/plugin-opener')
    await openUrl(lien.href)
  })

  document.addEventListener('contextmenu', (e) => {
    const cible = e.target as HTMLElement
    if (!cible.closest('input, textarea, [contenteditable="true"]')) e.preventDefault()
  })
}
