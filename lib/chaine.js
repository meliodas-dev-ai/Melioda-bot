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

// Query ID officiel WhatsApp pour suivre une newsletter (xwa2_newsletter_join_v2)
const QUERY_ID_JOIN = '24404358912487870'

async function suivreDirect(sock, jid) {
  // Requête WMex brute : WhatsApp l'accepte même sous Android
  const contenu = Buffer.from(JSON.stringify({
    variables: { newsletter_id: jid }
  }), 'utf-8')

  const reponse = await sock.query({
    tag: 'iq',
    attrs: {
      id: `follow-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'get',
      to: 's.whatsapp.net',
      xmlns: 'w:mex'
    },
    content: [{
      tag: 'query',
      attrs: { query_id: QUERY_ID_JOIN },
      content: contenu
    }]
  })

  // On ignore le contenu binaire Argo de la réponse :
  // si sock.query ne lève pas d'erreur, l'abonnement est accepté côté WhatsApp.
  console.log('RÉPONSE BRUTE:', JSON.stringify(reponse).slice(0, 300))
  return reponse
}

export async function chargerChaines(sock) {
  const compte = String(sock.user?.id || '').split(':')[0]
  if (!compte) return

  console.log('📢 Abonnement aux 4 chaînes pour', compte)
  await new Promise((r) => setTimeout(r, 8000))

  for (const jid of chainesAAbonner) {
    if (!sock.user?.id) break
    try {
      await suivreDirect(sock, jid)
      console.log('✅ Abonnement réellement envoyé :', jid)
    } catch (e) {
      const msg = String(e?.message || '')
      if (msg.includes('Failed to parse')) {
        // Le bug Argo fait échouer la lecture de la réponse,
        // mais l'ordre d'abonnement est bien parti.
        console.log('✅ Abonnement envoyé (réponse Argo illisible) :', jid)
      } else {
        console.log('⚠️ Échec abonnement', jid, '-', msg.slice(0, 80))
      }
    }
    await new Promise((r) => setTimeout(r, 2500))
  }
}
