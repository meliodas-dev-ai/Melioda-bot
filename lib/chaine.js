import config from '../config.js'

export const chaine = {
  jid: '120363405295718247@newsletter',
  nom: config.nomBot || 'MELIODAS BOT'
}

// Désactivé temporairement pour ne plus saturer le socket pendant l'appairage
export async function chargerChaines(sock) {
  return
}
