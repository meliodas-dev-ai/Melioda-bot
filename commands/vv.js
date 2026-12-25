import fs from 'fs'
import path from 'path'
import { downloadContentFromMessage, normalizeMessageContent, getContentType } from '@whiskeysockets/baileys'

const DOSSIER_VV = path.join(process.cwd(), 'cache_vv')
try { if (!fs.existsSync(DOSSIER_VV)) fs.mkdirSync(DOSSIER_VV, { recursive: true }) } catch {}

function deballer(message) {
  let inner = normalizeMessageContent(message)
  if (!inner) return null
  for (let i = 0; i < 4; i++) {
    if (inner.viewOnceMessage) inner = normalizeMessageContent(inner.viewOnceMessage.message)
    else if (inner.viewOnceMessageV2) inner = normalizeMessageContent(inner.viewOnceMessageV2.message)
    else if (inner.viewOnceMessageV2Extension) inner = normalizeMessageContent(inner.viewOnceMessageV2Extension.message)
    else if (inner.ephemeralMessage) inner = normalizeMessageContent(inner.ephemeralMessage.message)
    else break
  }
  return normalizeMessageContent(inner)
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

    const inner = deballer(m.message)
    if (!inner) return
    const type = getContentType(inner)
    if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(type)) return

    const media = inner[type]
    if (!media?.mediaKey && !media?.directPath && !media?.url) {
      console.log('⚠️ View-once sans média (session web) :', m.key.id)
      return
    }

    console.log('🕵️ View-once détecté, téléchargement immédiat :', m.key.id)

    // Téléchargement direct avec downloadContentFromMessage
    const stream = await downloadContentFromMessage(media, type.replace('Message', ''))
    const chunks = []
    for await (const chunk of stream) chunks.push(chunk)
    const buffer = Buffer.concat(chunks)

    const ext = type === 'imageMessage' ? 'jpg' : type === 'videoMessage' ? 'mp4' : 'ogg'
    fs.writeFileSync(path.join(DOSSIER_VV, `${m.key.id}.${ext}`), buffer)
    fs.writeFileSync(path.join(DOSSIER_VV, `${m.key.id}.json`), JSON.stringify({
      type,
      caption: media?.caption || ''
    }))
    console.log('✅ View-once sauvegardé :', m.key.id)
  } catch (e) {
    console.error('❌ Interception vv:', e?.message)
  }
}

export default {
  nom: 'vv',
  categorie: 'Media',
  desc: 'Récupérer une photo/vidéo à vue unique depuis le cache',
  run: async ({ sock, jid, msg }) => {
    const reply = (text) => sock.sendMessage(jid, { text }, { quoted: msg }).catch(() => {})
    try {
      const qInfo = msg.message?.extendedTextMessage?.contextInfo
      const id = qInfo?.stanzaId
      if (!id) return reply('⚠️ Réponds à une photo/vidéo à vue unique avec .vv')

      const metaPath = path.join(DOSSIER_VV, `${id}.json`)
      if (!fs.existsSync(metaPath)) {
        return reply("⚠️ Ce média n'a pas été intercepté à sa réception (session web ou message trop ancien).")
      }

      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'))
      const ext = meta.type === 'imageMessage' ? 'jpg' : meta.type === 'videoMessage' ? 'mp4' : 'ogg'
      const fichier = path.join(DOSSIER_VV, `${id}.${ext}`)
      if (!fs.existsSync(fichier)) return reply('⚠️ Fichier introuvable dans le cache.')

      const buffer = fs.readFileSync(fichier)
      const mediaType = meta.type.replace('Message', '')
      await sock.sendMessage(jid, { [mediaType]: buffer, caption: meta.caption || '' }, { quoted: msg })
    } catch (e) {
      console.error('Erreur .vv:', e?.message)
      await reply(`❌ Impossible de récupérer le média : ${e?.message || 'inconnue'}`)
    }
  }
};
