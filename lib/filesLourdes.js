// Une seule commande lourde à la fois : les autres attendent leur tour.
// Les commandes légères ne passent jamais par cette file.
const MAX_SIMULTANEES = 1
let actives = 0
const attente = []

function suivante() {
  if (actives >= MAX_SIMULTANEES || attente.length === 0) return
  const { tache, resoudre, rejeter } = attente.shift()
  actives++
  Promise.resolve()
    .then(tache)
    .then(resoudre, rejeter)
    .finally(() => {
      actives--
      suivante()
    })
}

export function enFile(tache) {
  return new Promise((resoudre, rejeter) => {
    attente.push({ tache, resoudre, rejeter })
    suivante()
  })
}

// Commandes qui consomment beaucoup de processeur (conversions, images, vidéos)
export const LOURDES = new Set([
  'sticker', 'vsticker', 'togif', 'tomp3', 'tovn', 'toimg',
  'crop', 'resize', 'rotate', 'grayscale', 'caption',
])
