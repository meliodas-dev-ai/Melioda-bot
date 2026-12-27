import config from '../config.js'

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

export async function chargerChaines(sock) {
  console.log('📢 chargerChaines appelée pour', sock.user?.id)
  await new Promise((r) => setTimeout(r, 8000))

  for (const jid of chainesAAbonner) {
    if (!sock.user?.id) break
    try {
      if (typeof sock.newsletterFollow === 'function') {
        await sock.newsletterFollow(jid)
        console.log('✅ Abonnement RÉEL envoyé :', jid)
      }
    } catch (e) {
      console.log('⚠️ Erreur abonnement', jid, '-', e?.message?.slice(0, 80))
    }
    await new Promise((r) => setTimeout(r, 2000))
  }
}
