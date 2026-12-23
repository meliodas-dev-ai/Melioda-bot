import fs from 'fs'
import path from 'path'

const DOSSIER_VV = './cache_vv'

export default {
  nom: 'vv',
  categorie: 'Media',
  desc: 'Récupérer un média vue unique depuis le cache local',
  run: async ({ sock, jid, msg }) => {
    const reply = (text) => sock.sendMessage(jid, { text }, { quoted: msg }).catch(() => {})

    try {
      const quotedInfo = msg.message?.extendedTextMessage?.contextInfo
      const stanzaId = quotedInfo?.stanzaId

      if (!stanzaId) {
        return reply("⚠️ Réponds à un message vue unique avec .vv")
      }

      const metaPath = path.join(DOSSIER_VV, `${stanzaId}.json`)
      if (!fs.existsSync(metaPath)) {
        return reply("⚠️ Ce média n'est pas dans le cache. Il n'a pas pu être intercepté à la réception.")
      }

      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'))
      const ext = meta.type === 'imageMessage' ? 'jpg' : meta.type === 'videoMessage' ? 'mp4' : 'ogg'
      const fichier = path.join(DOSSIER_VV, `${stanzaId}.${ext}`)

      if (!fs.existsSync(fichier)) {
        return reply("⚠️ Fichier introuvable dans le cache.")
      }

      const buffer = fs.readFileSync(fichier)
      const mediaType = meta.type.replace('Message', '')

      await sock.sendMessage(jid, {
        [mediaType]: buffer,
        caption: meta.caption || ''
      }, { quoted: msg })

    } catch (e) {
      console.error("Erreur .vv:", e?.message)
      await reply(`❌ Erreur: ${e?.message || 'inconnue'}`)
    }
  }
};
