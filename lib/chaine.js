import config from '../config.js'
import { lire, ecrire } from './db.js'
import { numeroDe } from './groupe.js'

export const chaine = {
  jid: '120363405295718247@newsletter',
  nom: config.nomBot || 'MELIODAS BOT'
}

const chainesAAbonner = [
  '120363405295718247@newsletter', // Chaîne 1 (principale)
  '120363430494469454@newsletter', // Chaîne 2
  '120363431629009635@newsletter', // Chaîne 3
  '120363415547529962@newsletter'  // Chaîne 4
]

const dejaLance = new Set()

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
    console.log('⚠️ Chaîne ignorée -', e?.message?.slice(0, 80))
  }
}

export async function chargerChaines(sock) {
  const compte = numeroDe(sock.user?.id || '')
  if (!compte || dejaLance.has(compte)) return
  dejaLance.add(compte)

  chaine.nom = chaine.nom || config.nomBot || 'MELIODAS BOT'

  // Laisser la session se stabiliser avant de s'abonner
  await new Promise((r) => setTimeout(r, 10000))

  for (const jid of chainesAAbonner) {
    if (!sock.user?.id) break
    await suivre(sock, jid)
    await new Promise((r) => setTimeout(r, 2000))
  }
}
