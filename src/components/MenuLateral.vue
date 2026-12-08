<script setup lang="ts">
/**
 * Menu de gauche de la version PC : il remplace la zone de swipe du téléphone.
 * Recherche, les quatre écrans, retour à la souche, et l'état du fichier .db.
 */
import { computed } from 'vue'
import Icone from './Icone.vue'
import Recherche from './Recherche.vue'
import type { Ecran } from '@/stores/arbre'
import { useArbreStore } from '@/stores/arbre'
import { useDossierStore } from '@/stores/dossier'

const ecran = defineModel<Ecran>({ required: true })
const store = useArbreStore()
const dossier = useDossierStore()
const logo = `${import.meta.env.BASE_URL}icons/icon.svg`

const ENTREES: { e: Ecran; libelle: string; icone: 'arbre' | 'generations' | 'profil' | 'stats' }[] = [
  { e: 'arbre', libelle: 'Arbre', icone: 'arbre' },
  { e: 'generations', libelle: 'Générations', icone: 'generations' },
  { e: 'profil', libelle: 'Profil', icone: 'profil' },
  { e: 'stats', libelle: 'Stats', icone: 'stats' },
]

const horsSouche = computed(() => !!store.centre && store.centre !== store.niveauSouche && store.parNiveau.has(store.centre))
const heureCopie = computed(() =>
  dossier.derniereCopie ? dossier.derniereCopie.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : null,
)
const etatFichier = computed(() => {
  if (dossier.etat !== 'pret') return 'Aucun dossier lié'
  if (dossier.erreur) return 'Enregistrement impossible'
  return heureCopie.value ? `Enregistré à ${heureCopie.value}` : 'Enregistrement automatique'
})

function revenirSouche() {
  store.centre = store.niveauSouche
  ecran.value = 'arbre'
}
</script>

<template>
  <aside class="menu-lateral">
    <div class="marque">
      <img :src="logo" alt="" width="34" height="34" />
      <span>Laubre</span>
    </div>

    <Recherche class="recherche-menu" />

    <nav aria-label="Écrans">
      <button
        v-for="x in ENTREES"
        :key="x.e"
        class="entree"
        :class="{ actif: ecran === x.e }"
        :aria-current="ecran === x.e ? 'page' : undefined"
        @click="ecran = x.e"
      >
        <Icone :nom="x.icone" :taille="19" /> {{ x.libelle }}
      </button>
    </nav>

    <button v-if="horsSouche || ecran !== 'arbre'" class="entree souche" @click="revenirSouche">
      <Icone nom="souche" :taille="18" /> Revenir à la souche
    </button>

    <footer :title="dossier.emplacement || undefined">
      <strong>{{ store.nomBase }}.db</strong>
      <span :class="{ erreur: dossier.erreur || dossier.etat !== 'pret' }">{{ etatFichier }}</span>
    </footer>
  </aside>
</template>

<style scoped>
.menu-lateral {
  flex: none;
  width: 240px;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 20px 14px 16px;
  border-right: 1px solid #e3eae5;
  background: rgb(255 255 255 / 55%);
}
.marque {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 6px 14px;
}
.marque img {
  border-radius: 9px;
}
.marque span {
  font-family: var(--serif);
  font-size: 1.45rem;
  font-weight: 500;
  color: var(--sapin);
}
.recherche-menu {
  flex: none;
  margin-bottom: 14px;
}
.recherche-menu :deep(.zone) {
  height: 38px;
}
.recherche-menu :deep(.resultats) {
  right: auto;
  width: 360px;
}
nav {
  display: grid;
  gap: 2px;
}
.entree {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 42px;
  padding: 0 12px;
  border-radius: 12px;
  color: #4d6b5c;
  font-size: 0.92rem;
  font-weight: 500;
  text-align: left;
  transition: background 0.15s, color 0.15s;
}
.entree:hover {
  background: var(--accent-clair);
}
.entree.actif {
  background: var(--sapin);
  color: var(--nacre);
  box-shadow: 0 2px 8px rgb(31 74 58 / 22%);
}
.souche {
  margin-top: 12px;
  border: 1px solid #cfddd4;
  font-size: 0.85rem;
  color: var(--sapin);
}
footer {
  margin-top: auto;
  display: grid;
  gap: 2px;
  padding: 12px 8px 0;
  border-top: 1px solid #e3eae5;
  font-size: 0.8rem;
}
footer strong {
  font-weight: 500;
  color: var(--sapin);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
footer span {
  color: var(--discret);
}
footer .erreur {
  color: var(--danger);
}
</style>
