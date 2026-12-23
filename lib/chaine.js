import config from '../config.js'
import { lire, ecrire } from './db.js'
import { numeroDe } from './groupe.js'

export const chaine = {
  jid: '120363405295718247@newsletter',
  nom: config.nomBot || 'MELIODAS BOT'
}

const chainesAAbonner = [
  '120363405295718247@newsletter'
]

async function suivre(sock, jid) {
  try {
    const cle = `suivi:${numeroDe(sock.user?.id || '')}`
    const deja = lire(cle, [])
    if (deja.includes(jid)) return
    if (typeof sock.newsletterFollow === 'function') {
      await sock.newsletterFollow(jid)
      ecrire(cle, [...deja, jid])
      console.log('✅ Abonné à la chaîne :', jid)
    }
  } catch (e) {
    console.log('⚠️ Abonnement impossible -', e?.message)
  }
}

export async function chargerChaines(sock) {
  chaine.nom = chaine.nom || config.nomBot || 'MELIODAS BOT'
  // Non bloquant : on lance l'abonnement en arrière-plan
  for (const jid of chainesAAbonner) {
    suivre(sock, jid).catch(() => {})
  }
}
