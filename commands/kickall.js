const attendre = (ms) => new Promise((r) => setTimeout(r, ms))

function chiffres(jid) {
  return String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '')
}

import { t } from '../lib/langue.js'

export default {
  nom: 'kickall',
  categorie: 'Groupe',
  desc: 'Retire tous les membres du groupe sauf le bot et l’admin principal',
  run: async ({ sock, jid, msg }) => {
    if (!jid.endsWith('@g.us')) {
      return sock.sendMessage(jid, { text: `⚠️ ${t('kickall_groupe')}` }, { quoted: msg })
    }

    const botIds = [
      chiffres(sock.user?.id),
      chiffres(sock.user?.lid),
      chiffres(sock.user?.phoneNumber)
    ].filter(Boolean)

    const auteurIds = [
      chiffres(msg.key?.participant),
      chiffres(msg.key?.participantPn),
      chiffres(msg.key?.remoteJid)
    ].filter(Boolean)

    try {
      const meta = await sock.groupMetadata(jid)
      const participants = meta.participants || []

      // Vérifier que l'expéditeur est admin
      const exp = participants.find((p) => {
        const nums = [chiffres(p.id), chiffres(p.phoneNumber), chiffres(p.lid)]
        return nums.some((n) => n && auteurIds.includes(n))
      })
      const estAdmin = exp?.admin === 'admin' || exp?.admin === 'superadmin'
      if (!estAdmin) {
        return sock.sendMessage(jid, { text: `⚠️ ${t('kickall_admin')}` }, { quoted: msg })
      }

      // Cibles : tout le monde SAUF le bot et l'auteur de la commande
      const cibles = participants
        .filter((p) => {
          const nums = [chiffres(p.id), chiffres(p.phoneNumber), chiffres(p.lid)].filter(Boolean)
          const estBot = nums.some((n) => botIds.includes(n))
          const estAuteur = nums.some((n) => auteurIds.includes(n))
          return !estBot && !estAuteur
        })
        .map((p) => p.id)

      if (cibles.length === 0) {
        return sock.sendMessage(jid, { text: `ℹ️ ${t('kickall_ok')}` }, { quoted: msg })
      }

      await sock.sendMessage(jid, { text: `⏳ ${t('__TRAD__RXhwdWxzaW9uIGRl__')} ${cibles.length} ${t('__TRAD__bWVtYnJlKHMp__')}…` }, { quoted: msg })

      for (let i = 0; i < cibles.length; i += 10) {
        const lot = cibles.slice(i, i + 10)
        try {
          await sock.groupParticipantsUpdate(jid, lot, 'remove')
        } catch (e) {
          console.log('⚠️ Lot kickall échoué :', e?.message)
        }
        await attendre(800)
      }

      console.log(`✅ kickall terminé sur ${jid} : ${cibles.length} retiré(s)`)
    } catch (e) {
      console.error('❌ Erreur .kickall :', e?.message)
      await sock.sendMessage(jid, { text: `❌ ${t('__TRAD__RXJyZXVyIDo=__')} ${e?.message || 'inconnue'}` }, { quoted: msg }).catch(() => {})
    }
  }
}
