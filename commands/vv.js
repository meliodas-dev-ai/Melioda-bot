import fs from 'fs'
import path from 'path'
import os from 'os'
import { downloadMediaMessage, normalizeMessageContent, getContentType } from '@whiskeysockets/baileys'

const DOSSIER_VV = path.join(os.tmpdir(), 'cache_vv')
try {
  if (!fs.existsSync(DOSSIER_VV)) fs.mkdirSync(DOSSIER_VV, { recursive: true })
} catch (e) {
  console.error('⚠️ Impossible de créer cache_vv:', e.message)
}

export async function intercepterViewOnce(sock, m) {
  try {
    if (!m?.message) return
    let inner = normalizeMessageContent(m.message)
    if (inner?.viewOnceMessage) inner = normalizeMessageContent(inner.viewOnceMessage.message)
    if (inner?.viewOnceMessageV2) inner = normalizeMessageContent(inner.viewOnceMessageV2.message)
    if (inner?.viewOnceMessageV2Extension) inner = normalizeMessageContent(inner.viewOnceMessageV2Extension.message)
    if (!inner) return

    const type = getContentType(inner)
    const isViewOnce = Boolean(
      m.key?.isViewOnce ||
      inner?.imageMessage?.viewOnce ||
      inner?.videoMessage?.viewOnce ||
      inner?.audioMessage?.viewOnce ||
      m.message?.viewOnceMessage ||
      m.message?.viewOnceMessageV2 ||
      m.message?.viewOnceMessageV2Extension
    )
    if (!isViewOnce || !['imageMessage', 'videoMessage', 'audioMessage'].includes(type)) return

    const buffer = await downloadMediaMessage(
      { key: m.key, message: inner },
      'buffer',
      {},
      { logger: console, reuploadRequest: sock.updateMediaMessage }
    )

    const ext = type === 'imageMessage' ? 'jpg' : type === 'videoMessage' ? 'mp4' : 'ogg'
    fs.writeFileSync(path.join(DOSSIER_VV, `${m.key.id}.${ext}`), buffer)
    fs.writeFileSync(path.join(DOSSIER_VV, `${m.key.id}.json`), JSON.stringify({ type, caption: inner[type]?.caption || '' }))
    console.log('✅ View-once intercepté:', m.key.id)
  } catch (e) {
    console.error('❌ Erreur interception view-once:', e?.message)
  }
}

export default {
  nom: 'vv',
  categorie: 'Media',
  desc: 'Récupérer un média vue unique depuis le cache local',
  run: async ({ sock, jid, msg }) => {
    const reply = (text) => sock.sendMessage(jid, { text }, { quoted: msg }).catch(() => {})
    try {
      const stanzaId = msg.message?.extendedTextMessage?.contextInfo?.stanzaId
      if (!stanzaId) return reply("⚠️ Réponds à un message vue unique avec .vv")
      const metaPath = path.join(DOSSIER_VV, `${stanzaId}.json`)
      if (!fs.existsSync(metaPath)) return reply("⚠️ Ce média n'a pas pu être intercepté à la réception.")
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'))
      const ext = meta.type === 'imageMessage' ? 'jpg' : meta.type === 'videoMessage' ? 'mp4' : 'ogg'
      const fichier = path.join(DOSSIER_VV, `${stanzaId}.${ext}`)
      if (!fs.existsSync(fichier)) return reply("⚠️ Fichier introuvable dans le cache.")
      const buffer = fs.readFileSync(fichier)
      const mediaType = meta.type.replace('Message', '')
      await sock.sendMessage(jid, { [mediaType]: buffer, caption: meta.caption || '' }, { quoted: msg })
    } catch (e) {
      console.error("Erreur .vv:", e?.message)
      await reply(`❌ Erreur: ${e?.message || 'inconnue'}`)
    }
  }
};
