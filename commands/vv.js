import fs from 'fs'
import path from 'path'
import { downloadMediaMessage, normalizeMessageContent, getContentType } from '@whiskeysockets/baileys'

const DOSSIER_VV = path.join(process.cwd(), 'cache_vv')
try {
  if (!fs.existsSync(DOSSIER_VV)) fs.mkdirSync(DOSSIER_VV, { recursive: true })
} catch (e) {}

function deballer(message) {
  let inner = normalizeMessageContent(message)
  if (!inner) return null
  for (let i = 0; i < 3; i++) {
    if (inner.viewOnceMessage) inner = normalizeMessageContent(inner.viewOnceMessage.message)
    else if (inner.viewOnceMessageV2) inner = normalizeMessageContent(inner.viewOnceMessageV2.message)
    else if (inner.viewOnceMessageV2Extension) inner = normalizeMessageContent(inner.viewOnceMessageV2Extension.message)
    else break
  }
  return normalizeMessageContent(inner)
}

function avecTimeout(promesse, ms = 10000) {
  return Promise.race([
    promesse,
    new Promise((_, rej) => setTimeout(() => rej(new Error('Délai dépassé')), ms))
  ])
}

export async function intercepterViewOnce(sock, m) {
  try {
    if (!m?.message || !m.key?.id) return
    const estVO = Boolean(
      m.key?.isViewOnce ||
      m.message?.viewOnceMessage ||
      m.message?.viewOnceMessageV2 ||
      m.message?.viewOnceMessageV2Extension ||
      m.message?.imageMessage?.viewOnce ||
      m.message?.videoMessage?.viewOnce ||
      m.message?.audioMessage?.viewOnce
    )
    if (!estVO) return

    console.log('🕵️ View-once détecté:', m.key.id)
    const inner = deballer(m.message)
    if (!inner) return
    const type = getContentType(inner)
    if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(type)) return

    let buffer
    try {
      buffer = await avecTimeout(downloadMediaMessage(
        m, 'buffer', {},
        { logger: console, reuploadRequest: sock.updateMediaMessage?.bind(sock) }
      ))
    } catch {
      buffer = await avecTimeout(downloadMediaMessage(
        { key: m.key, message: inner }, 'buffer', {},
        { logger: console, reuploadRequest: sock.updateMediaMessage?.bind(sock) }
      ))
    }

    const ext = type === 'imageMessage' ? 'jpg' : type === 'videoMessage' ? 'mp4' : 'ogg'
    fs.writeFileSync(path.join(DOSSIER_VV, `${m.key.id}.${ext}`), buffer)
    fs.writeFileSync(path.join(DOSSIER_VV, `${m.key.id}.json`), JSON.stringify({
      type,
      caption: inner[type]?.caption || ''
    }))
    console.log('✅ View-once intercepté:', m.key.id)
  } catch (e) {
    console.error('❌ Erreur interception view-once:', e?.message)
  }
}

export default {
  nom: 'vv',
  categorie: 'Media',
  desc: 'Récupérer un média vue unique',
  run: async ({ sock, jid, msg }) => {
    const reply = (text) => sock.sendMessage(jid, { text }, { quoted: msg }).catch(() => {})
    try {
      const quotedInfo = msg.message?.extendedTextMessage?.contextInfo
      const quoted = quotedInfo?.quotedMessage
      const stanzaId = quotedInfo?.stanzaId
      if (!stanzaId && !quoted) return reply("⚠️ Réponds à une photo/vidéo vue unique avec .vv")

      if (stanzaId) {
        const metaPath = path.join(DOSSIER_VV, `${stanzaId}.json`)
        if (fs.existsSync(metaPath)) {
          const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'))
          const ext = meta.type === 'imageMessage' ? 'jpg' : meta.type === 'videoMessage' ? 'mp4' : 'ogg'
          const fichier = path.join(DOSSIER_VV, `${stanzaId}.${ext}`)
          if (fs.existsSync(fichier)) {
            const buffer = fs.readFileSync(fichier)
            const mediaType = meta.type.replace('Message', '')
            return await sock.sendMessage(jid, { [mediaType]: buffer, caption: meta.caption || '' }, { quoted: msg })
          }
        }
      }

      if (!quoted) return reply("⚠️ Média non intercepté et aucun message cité.")

      const inner = deballer(quoted)
      if (!inner) return reply("⚠️ Contenu du message cité illisible.")
      const type = getContentType(inner)
      if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(type)) {
        return reply(`⚠️ Ce n'est pas un média valide (${type || 'inconnu'}).`)
      }

      const buffer = await avecTimeout(downloadMediaMessage(
        {
          key: {
            remoteJid: msg.key.remoteJid,
            id: stanzaId || msg.key.id,
            participant: quotedInfo?.participant || msg.key.participant || msg.key.remoteJid,
            fromMe: false
          },
          message: inner,
          messageTimestamp: Math.floor(Date.now() / 1000)
        },
        'buffer', {},
        { logger: console, reuploadRequest: sock.updateMediaMessage?.bind(sock) }
      ))

      const ext = type === 'imageMessage' ? 'jpg' : type === 'videoMessage' ? 'mp4' : 'ogg'
      if (stanzaId) {
        try {
          fs.writeFileSync(path.join(DOSSIER_VV, `${stanzaId}.${ext}`), buffer)
          fs.writeFileSync(path.join(DOSSIER_VV, `${stanzaId}.json`), JSON.stringify({ type, caption: inner[type]?.caption || '' }))
        } catch {}
      }

      const mediaType = type.replace('Message', '')
      await sock.sendMessage(jid, { [mediaType]: buffer, caption: inner[type]?.caption || '' }, { quoted: msg })
    } catch (e) {
      console.error("Erreur .vv:", e?.message)
      await reply(`❌ Impossible de récupérer le média : ${e?.message || 'inconnue'}`)
    }
  }
};
