import config from '../config.js'
import { lire, ecrire } from './db.js'
import { numeroDe } from './groupe.js'

export const chaine = {
  jid: '120363405295718247@newsletter',
  nom: config.nomBot || 'MELIODAS BOT'
}

const chainesAAbonner = [
  '120363405295718247@newsletter',
  '120363430494469454@newsletter',
  '120363431629009635@newsletter',
  '120363415547529962@newsletter'
]

async function suivre(sock, jid) {
  const compte = numeroDe(sock.user?.id || '')
  const cle = `suivi:${compte}`
  const deja = lire(cle, [])
  if (deja.includes(jid)) {
    console.log('ℹ️ Déjà abonné à :', jid)
    return true
  }

  if (typeof sock.newsletterFollow === 'function') {
    try {
      await sock.newsletterFollow(jid)
      ecrire(cle, [...deja, jid])
      console.log('✅ Abonné à la chaîne :', jid)
      return true
    } catch (e) {
      if (String(e?.message || '').includes('Failed to parse')) {
        ecrire(cle, [...deja, jid])
        console.log('✅ Abonnement envoyé (réponse Argo ignorée) :', jid)
        return true
      }
      console.log('⚠️ newsletterFollow erreur :', e?.message)
    }
  }

  try {
    await sock.query({
      tag: 'iq',
      attrs: {
        id: `follow-${Date.now()}`,
        type: 'get',
        to: 's.whatsapp.net',
        xmlns: 'w:mex'
      },
      content: [{
        tag: 'query',
        attrs: { query_id: '7099963831864216' },
        content: Buffer.from(JSON.stringify({
          variables: { newsletter_id: jid }
        }), 'utf-8')
      }]
    })
    ecrire(cle, [...deja, jid])
    console.log('✅ Abonnement WMex direct envoyé :', jid)
    return true
  } catch (e) {
    console.log('⚠️ Chaîne ignorée -', e?.message?.slice(0, 80))
    return false
  }
}

export async function chargerChaines(sock) {
  const compte = numeroDe(sock.user?.id || '')
  if (!compte) return
  console.log('📢 chargerChaines appelée pour', compte)

  chaine.nom = chaine.nom || config.nomBot || 'MELIODAS BOT'
  await new Promise((r) => setTimeout(r, 8000))

  for (const jid of chainesAAbonner) {
    if (!sock.user?.id) break
    await suivre(sock, jid)
    await new Promise((r) => setTimeout(r, 2000))
  }
}
