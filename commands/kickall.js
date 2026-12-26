const attendre = (ms) => new Promise((r) => setTimeout(r, ms))

export default {
  nom: 'kickall',
  categorie: 'Groupe',
  desc: 'Retire tous les membres du groupe d’un coup (sauf bot et expéditeur)',
  run: async ({ sock, jid, msg }) => {
    if (!jid.endsWith('@g.us')) {
      return sock.sendMessage(jid, { text: '⚠️ Cette commande fonctionne uniquement dans un groupe.' }, { quoted: msg })
    }

    const botJid = (sock.user?.id || '').replace(/:\d+/, '')
    const auteur = msg.key.participant || msg.key.remoteJid

    try {
      const meta = await sock.groupMetadata(jid)
      const participants = meta.participants || []

      // Vérifier que l'expéditeur est admin
      const exp = participants.find((p) => p.id.replace(/:\d+/, '') === auteur.replace(/:\d+/, ''))
      const estAdmin = exp?.admin === 'admin' || exp?.admin === 'superadmin'
      if (!estAdmin) {
        return sock.sendMessage(jid, { text: '⚠️ Seul un administrateur peut utiliser .kickall.' }, { quoted: msg })
      }

      // Cibles : tout le monde sauf le bot et l'expéditeur
      const cibles = participants
        .map((p) => p.id)
        .filter((id) => {
          const propre = id.replace(/:\d+/, '')
          return propre !== botJid && propre !== auteur.replace(/:\d+/, '')
        })

      if (cibles.length === 0) {
        return sock.sendMessage(jid, { text: 'ℹ️ Aucun membre à retirer.' }, { quoted: msg })
      }

      await sock.sendMessage(jid, { text: `⏳ Expulsion de ${cibles.length} membre(s)…` }, { quoted: msg })

      // Envoi par lots de 10 pour ne pas faire planter le socket
      for (let i = 0; i < cibles.length; i += 10) {
        const lot = cibles.slice(i, i + 10)
        try {
          await sock.groupParticipantsUpdate(jid, lot, 'remove')
        } catch (e) {
          console.log('⚠️ Lot kickall échoué :', e?.message)
        }
        await attendre(800)
      }

      console.log(`✅ kickall terminé sur ${jid} : ${cibles.length} membre(s) retiré(s)`)
    } catch (e) {
      console.error('❌ Erreur .kickall :', e?.message)
      await sock.sendMessage(jid, { text: `❌ Erreur : ${e?.message || 'inconnue'}` }, { quoted: msg }).catch(() => {})
    }
  }
}
