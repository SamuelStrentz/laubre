<script setup lang="ts">
/**
 * L'arbre sur grand écran (PC) : même principe que sur le téléphone, mais
 * quatre générations à la fois — la personne au centre, ses parents,
 * grands-parents et arrière-grands-parents (1 + 2 + 4 + 8 bulles).
 *  - clic sur un ancêtre : il passe au centre ;
 *  - double-clic : fiche flottante (un simple clic suffit pour la bulle verte) ;
 *  - clic droit : menu d'options (actes renseignés…) ;
 *  - clic sur une bulle « + » : ajout de l'individu manquant.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import Icone from './Icone.vue'
import BulleIcone from './BulleIcone.vue'
import { useArbreStore } from '@/stores/arbre'
import { useAppuiLong } from '@/composables/useAppuiLong'
import { annee, nomComplet, PARENT_INCONNU, type Individu } from '@/domain/individu'

const emit = defineEmits<{ fiche: [niveau: string]; ajouter: [niveau: string]; options: [niveau: string] }>()
const store = useArbreStore()
const long = useAppuiLong()

const GENERATIONS = 3 // au-dessus de la personne au centre
const RAYONS = [46, 34, 27, 21] // centre, parents, grands-parents, arrière-grands-parents
const ETIQUETTE = [0, 64, 58, 50] // hauteur des noms sous chaque bulle (départ des traits)

const scene = ref<HTMLElement>()
const L = ref(1200)
const H = ref(760)
let observateur: ResizeObserver | undefined
onMounted(() => {
  observateur = new ResizeObserver(([e]) => {
    L.value = e.contentRect.width
    H.value = e.contentRect.height
  })
  if (scene.value) observateur.observe(scene.value)
})
onBeforeUnmount(() => {
  observateur?.disconnect()
  clearTimeout(minuteur)
})

const centre = computed(() => (store.centre && store.parNiveau.has(store.centre) ? store.centre : store.niveauSouche))
const animation = ref(0)

const individuDe = (n: string): Individu | null => store.parNiveau.get(n) ?? null
/** Individu connu dont on peut remonter la branche (un parent inconnu la ferme). */
const ouvert = (n: string) => !!individuDe(n) && !individuDe(n)!.inconnu
const centreInconnu = computed(() => !!individuDe(centre.value)?.inconnu)

// ----------------------------------------------------------- géométrie
const geo = computed(() => {
  const largeur = Math.min(L.value - 48, 1480)
  const x0 = (L.value - largeur) / 2
  const haut = 96
  const pas = Math.max(120, (Math.max(H.value, 600) - 150 - haut - 24) / 3.15)
  const y = [0, 0, 0, 0]
  y[3] = haut + 24
  y[2] = y[3] + pas
  y[1] = y[2] + pas
  y[0] = y[1] + pas * 1.15
  /** Abscisse du k-ième individu (de gauche à droite) de la génération d. */
  const x = (d: number, k: number) => x0 + ((k + 0.5) * largeur) / 2 ** d
  return { x, y, largeur }
})

interface Noeud {
  n: string
  d: number
  x: number
  y: number
  r: number
  individu: Individu | null
}

/** Ancêtres affichés : une bulle par place dont l'enfant est connu (bulle « + » si elle est vide). */
const noeuds = computed<Noeud[]>(() => {
  if (centreInconnu.value) return []
  const liste: Noeud[] = []
  for (let d = 1; d <= GENERATIONS; d++) {
    for (let k = 0; k < 2 ** d; k++) {
      const n = centre.value + k.toString(2).padStart(d, '0')
      if (!ouvert(n.slice(0, -1))) continue
      liste.push({ n, d, x: geo.value.x(d, k), y: geo.value.y[d], r: RAYONS[d], individu: individuDe(n) })
    }
  }
  return liste
})

const traits = computed(() =>
  noeuds.value.map((o) => {
    const enfant = o.n.slice(0, -1)
    const de = enfant.length - centre.value.length
    const k = de === 0 ? 0 : parseInt(enfant.slice(centre.value.length), 2)
    const xe = de === 0 ? L.value / 2 : geo.value.x(de, k)
    const y0 = geo.value.y[de] - RAYONS[de] - 6
    const y1 = o.y + o.r + ETIQUETTE[o.d]
    const courbe = Math.min(60, (y0 - y1) / 2)
    return {
      n: o.n,
      classe: [o.d === 1 ? 'plein' : o.d === 2 ? 'leger' : 'pointille', o.individu ? '' : 'absent'],
      d: `M${xe} ${y0} C${xe} ${y0 - courbe}, ${o.x} ${y1 + courbe}, ${o.x} ${y1}`,
    }
  }),
)

const prenomDe = (i: Individu) => (i.inconnu ? PARENT_INCONNU : i.prenom1 || i.nom)
const nomDe = (i: Individu) => (i.inconnu ? '' : i.prenom1 ? i.nom : '')
function datesDe(i: Individu): string {
  const a = annee(i.naissance_date)
  const b = annee(i.deces_date)
  return a && b ? `${a} – ${b}` : a ? `° ${a}` : b ? `† ${b}` : ''
}
const role = (n: string) => (n.endsWith('0') ? 'Père' : 'Mère')
function libelleAjout(o: Noeud): string {
  const enfant = individuDe(o.n.slice(0, -1))
  return `Ajouter : ${role(o.n).toLowerCase()} de ${enfant ? nomComplet(enfant) : 'cette personne'}`
}

/** Conjoint ou conjointe de la personne au centre : même préfixe, dernier chiffre inversé. */
const conjoint = computed(() => {
  const c = centre.value
  const n = c.slice(0, -1) + (c.endsWith('0') ? '1' : '0')
  return individuDe(n) ? n : null
})
const conjointADroite = computed(() => centre.value.endsWith('0'))
const enfant = computed(() => (centre.value.length > 1 && centre.value !== store.niveauSouche ? centre.value.slice(0, -1) : null))
const libelleGeneration = computed(() =>
  centre.value === store.niveauSouche ? `La souche · niveau ${centre.value}` : `Génération ${centre.value.length - 1} · niveau ${centre.value}`,
)

// ------------------------------------------------------------ gestes
let dernier: { n: string; t: number } | null = null
let minuteur: ReturnType<typeof setTimeout> | undefined
const DOUBLE = 300 // ms

function recentrer(n: string) {
  store.centre = n
  animation.value++
}

function clicCentre(n: string) {
  if (!long.clicNormal()) return
  clearTimeout(minuteur)
  dernier = null
  emit('fiche', n)
}

/** Clic simple (différé pour laisser place au double-clic) ou double-clic. */
function clic(n: string) {
  if (!long.clicNormal()) return
  const t = Date.now()
  if (dernier && dernier.n === n && t - dernier.t < DOUBLE) {
    clearTimeout(minuteur)
    dernier = null
    emit('fiche', n)
    return
  }
  dernier = { n, t }
  clearTimeout(minuteur)
  minuteur = setTimeout(() => {
    dernier = null
    recentrer(n)
  }, DOUBLE)
}
</script>

<template>
  <section ref="scene" class="arbre-large" aria-label="Arbre">
    <p class="generation">
      <span>{{ libelleGeneration }}</span>
      <small>Clic : centrer · double-clic : fiche · clic droit : actes</small>
    </p>

    <div :key="animation" class="plan">
      <svg class="traits" :width="L" :height="H" aria-hidden="true">
        <g fill="none" stroke-linecap="round">
          <path v-for="t in traits" :key="t.n" :d="t.d" :class="t.classe" />
        </g>
      </svg>

      <div
        v-for="o in noeuds"
        :key="o.n"
        class="noeud"
        :class="`g${o.d}`"
        :style="{ left: `${o.x}px`, top: `${o.y - o.r}px`, width: `${Math.min(170, geo.largeur / 2 ** o.d - 8)}px` }"
      >
        <template v-if="o.individu">
          <button
            class="bulle"
            :class="{ inconnu: o.individu.inconnu }"
            :style="{ width: `${o.r * 2}px`, height: `${o.r * 2}px` }"
            :title="o.individu.inconnu ? PARENT_INCONNU : nomComplet(o.individu)"
            :aria-label="nomComplet(o.individu)"
            v-on="long.ecouteurs(() => emit('options', o.n))"
            @click="clic(o.n)"
          >
            <BulleIcone :niveau="o.n" :taille="Math.round(o.r * 0.95)" />
          </button>
          <span class="etiquette" :class="{ inconnu: o.individu.inconnu }">
            <strong>{{ prenomDe(o.individu) }}</strong>
            <span v-if="nomDe(o.individu)" class="nom">{{ nomDe(o.individu) }}</span>
            <small v-if="!o.individu.inconnu && datesDe(o.individu)">{{ datesDe(o.individu) }}</small>
          </span>
        </template>
        <template v-else>
          <button
            class="bulle fantome"
            :style="{ width: `${o.r * 2}px`, height: `${o.r * 2}px` }"
            :title="libelleAjout(o)"
            :aria-label="libelleAjout(o)"
            @click="emit('ajouter', o.n)"
          >
            +
          </button>
          <span v-if="o.d === 1" class="etiquette absent">{{ role(o.n) }} à compléter</span>
        </template>
      </div>

      <!-- Personne au centre -->
      <div v-if="individuDe(centre)" class="noeud g0" :style="{ left: `${L / 2}px`, top: `${geo.y[0] - RAYONS[0]}px` }">
        <button
          class="bulle"
          :class="{ inconnu: centreInconnu }"
          :style="{ width: `${RAYONS[0] * 2}px`, height: `${RAYONS[0] * 2}px` }"
          :title="`${nomComplet(individuDe(centre)!)} : ouvrir la fiche`"
          :aria-label="`${nomComplet(individuDe(centre)!)}, ouvrir la fiche`"
          v-on="long.ecouteurs(() => emit('options', centre))"
          @click="clicCentre(centre)"
        >
          <BulleIcone :niveau="centre" :taille="44" />
        </button>
        <span class="nom-centre" :class="{ inconnu: centreInconnu }">{{ nomComplet(individuDe(centre)!) }}</span>
        <small v-if="!centreInconnu && datesDe(individuDe(centre)!)" class="dates-centre">{{ datesDe(individuDe(centre)!) }}</small>
        <button v-if="enfant && individuDe(enfant)" class="lien-nav" @click="recentrer(enfant)">
          <Icone nom="bas" :taille="14" /> {{ nomComplet(individuDe(enfant)!) }}
        </button>
      </div>

      <button
        v-if="conjoint"
        class="lien-nav vers-conjoint"
        :class="conjointADroite ? 'a-droite' : 'a-gauche'"
        :style="{ left: `${L / 2 + (conjointADroite ? RAYONS[0] + 28 : -RAYONS[0] - 28)}px`, top: `${geo.y[0]}px` }"
        :title="`Aller au conjoint : ${nomComplet(individuDe(conjoint)!)}`"
        @click="recentrer(conjoint)"
      >
        <Icone v-if="!conjointADroite" nom="gauche" :taille="14" />
        <span>{{ nomComplet(individuDe(conjoint)!) }}</span>
        <Icone v-if="conjointADroite" nom="droite" :taille="14" />
      </button>
    </div>
  </section>
</template>

<style scoped>
.arbre-large {
  position: relative;
  height: 100%;
  overflow: hidden;
  user-select: none;
}
.generation {
  position: absolute;
  top: 18px;
  left: 0;
  right: 0;
  margin: 0;
  display: grid;
  justify-items: center;
  gap: 4px;
  z-index: 1;
  pointer-events: none;
}
.generation span {
  font-size: 0.78rem;
  font-weight: 500;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #5e7a6b;
}
.generation small {
  font-size: 0.74rem;
  color: #9aafa3;
}
.plan {
  position: absolute;
  inset: 0;
  animation: arrivee 0.35s ease-out;
}
@keyframes arrivee {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
}
.traits {
  position: absolute;
  inset: 0;
}
.plein {
  stroke: #7fa894;
  stroke-width: 1.6;
}
.leger {
  stroke: var(--sauge);
  stroke-width: 1.3;
}
.pointille {
  stroke: var(--sauge);
  stroke-width: 1.2;
  stroke-dasharray: 2 5;
}
.absent {
  stroke: var(--sauge-pale);
}
.noeud {
  position: absolute;
  transform: translateX(-50%);
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 6px;
  pointer-events: none;
}
.noeud > * {
  pointer-events: auto;
}
.bulle {
  display: grid;
  place-items: center;
  border-radius: 50%;
  transition: transform 0.14s ease, box-shadow 0.14s ease;
}
.bulle:hover {
  transform: scale(1.07);
}
.bulle:active {
  transform: scale(0.95);
}
.g0 .bulle {
  background: var(--sapin);
  color: var(--nacre);
  box-shadow: 0 0 0 7px var(--accent-clair), 0 12px 30px rgb(31 74 58 / 22%);
}
.g1 .bulle {
  background: #fff;
  border: 1.5px solid var(--sapin);
  color: var(--sapin);
  box-shadow: 0 4px 14px rgb(31 74 58 / 10%);
}
.g2 .bulle {
  background: #fff;
  border: 1.5px solid #7fa894;
  color: #3f6b57;
  box-shadow: 0 3px 10px rgb(31 74 58 / 8%);
}
.g3 .bulle {
  background: var(--sauge);
  color: #fff;
  box-shadow: 0 0 0 4px var(--fond);
}
.bulle.inconnu {
  background: #d7dcd9;
  border-color: #b9c2bd;
  color: #8a948f;
  box-shadow: none;
}
.g0 .bulle.inconnu {
  box-shadow: 0 0 0 7px #eceeed;
}
.bulle.fantome {
  background: transparent;
  border: 1.5px dashed var(--sauge);
  color: #7fa894;
  font-size: 1.3rem;
  box-shadow: none;
}
.g3 .bulle.fantome {
  font-size: 1rem;
  border-width: 1px;
}
.etiquette {
  display: grid;
  gap: 1px;
  max-width: 100%;
  line-height: 1.25;
}
.etiquette > * {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.etiquette strong {
  font-weight: 500;
  color: var(--sapin);
}
.etiquette .nom {
  color: #5e7a6b;
}
.etiquette small {
  font-size: 0.72rem;
  color: #9aafa3;
}
.g1 .etiquette {
  font-size: 0.92rem;
}
.g2 .etiquette {
  font-size: 0.82rem;
}
.g3 .etiquette {
  font-size: 0.74rem;
}
.g3 .etiquette small {
  font-size: 0.68rem;
}
.etiquette.inconnu strong,
.etiquette.absent {
  color: #8a948f;
  font-weight: 400;
}
.etiquette.absent {
  font-size: 0.85rem;
  color: #7fa894;
}
.g0 {
  width: 340px;
  gap: 8px;
}
.nom-centre {
  margin-top: 6px;
  font-family: var(--serif);
  font-size: 1.35rem;
  line-height: 1.2;
  color: var(--sapin);
}
.nom-centre.inconnu {
  color: var(--discret);
}
.dates-centre {
  margin-top: -4px;
  font-size: 0.8rem;
  color: #7f9a8b;
}
.lien-nav {
  min-height: 36px;
  padding: 0 14px;
  border-radius: 18px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  color: #5e7a6b;
  transition: background 0.15s;
}
.lien-nav:hover {
  background: var(--accent-clair);
}
.vers-conjoint {
  position: absolute;
  z-index: 2;
  max-width: 260px;
  transform: translateY(-50%);
}
.vers-conjoint span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.vers-conjoint.a-gauche {
  transform: translate(-100%, -50%);
}
</style>
