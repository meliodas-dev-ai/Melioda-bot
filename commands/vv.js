import fs from 'fs'
import os from 'os'
import path from 'path'
import { downloadMediaMessage, normalizeMessageContent, getContentType } from '@whiskeysockets/baileys'

const DOSSIER_VV = path.join(os.tmpdir(), 'cache_vv')
try { fs.mkdirSync(DOSSIER_VV, { recursive: true }) } catch (e) { console.log('⚠️ mkdir vv:', e.message) }
if (!global.__vvCache) global.__vvCache = new Map()

function deballer(message) {
  let inner = normalizeMessageContent(message)
  if (!inner) return null
  for (let i = 0; i < 3; i++) {
    if (inner?.viewOnceMessage) inner = normalizeMessageContent(inner.viewOnceMessage.message)
    else if (inner?.viewOnceMessageV2) inner = normalizeMessageContent(inner.viewOnceMessageV2.message)
    else if (inner?.viewOnceMessageV2Extension) inner = normalizeMessageContent(inner.viewOnceMessageV2Extension.message)
    else break
  }
  return normalizeMessageContent(inner)
}

function avecTimeout(p, ms = 10000) {
  return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('Timeout')), ms))])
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

    console.log('🕵️ View-once détecté:', m.key.id)
    const buffer = await avecTimeout(
      downloadMediaMessage(
        { key: m.key, message: inner },
        'buffer',
        {},
        { logger: console, reuploadRequest: sock.updateMediaMessage?.bind(sock) }
      ),
      10000
    )

    const ext = type === 'imageMessage' ? 'jpg' : type === 'videoMessage' ? 'mp4' : 'ogg'
    const meta = { type, caption: inner[type]?.caption || '' }

    // 1) Sauvegarde en mémoire (fiable même si disque bloqué)
    global.__vvCache.set(m.key.id, { ...meta, buffer })

    // 2) Sauvegarde sur disque dans /tmp
    try {
      fs.writeFileSync(path.join(DOSSIER_VV, `${m.key.id}.${ext}`), buffer)
      fs.writeFileSync(path.join(DOSSIER_VV, `${m.key.id}.json`), JSON.stringify(meta))
    } catch (e) {
      console.log('⚠️ Écriture cache vv:', e.message)
    }

    console.log('✅ View-once sauvegardé:', m.key.id)
  } catch (e) {
    console.error('❌ Interception vv:', e?.message)
  }
}

export default {
  nom: 'vv',
  categorie: 'Media',
  desc: 'Récupérer une photo/vidéo à vue unique',
  run: async ({ sock, jid, msg }) => {
    const reply = (text) => sock.sendMessage(jid, { text }, { quoted: msg }).catch(() => {})
    try {
      const qInfo = msg.message?.extendedTextMessage?.contextInfo
      const quoted = qInfo?.quotedMessage
      const id = qInfo?.stanzaId
      if (!quoted && !id) return reply('⚠️ Réponds à une photo/vidéo à vue unique avec .vv')

      // 1) Cache mémoire
      if (id && global.__vvCache?.has(id)) {
        const c = global.__vvCache.get(id)
        const mType = c.type.replace('Message', '')
        return await sock.sendMessage(jid, { [mType]: c.buffer, caption: c.caption || '' }, { quoted: msg })
      }

      // 2) Cache disque /tmp
      if (id) {
        const metaPath = path.join(DOSSIER_VV, `${id}.json`)
        if (fs.existsSync(metaPath)) {
          const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'))
          const ext = meta.type === 'imageMessage' ? 'jpg' : meta.type === 'videoMessage' ? 'mp4' : 'ogg'
          const fichier = path.join(DOSSIER_VV, `${id}.${ext}`)
          if (fs.existsSync(fichier)) {
            const buf = fs.readFileSync(fichier)
            const mType = meta.type.replace('Message', '')
            return await sock.sendMessage(jid, { [mType]: buf, caption: meta.caption || '' }, { quoted: msg })
          }
        }
      }

      // 3) Fallback direct (si le message cité a encore le lien)
      if (!quoted) return reply("⚠️ Ce média n'a pas été intercepté à sa réception.")
      const inner = deballer(quoted)
      if (!inner) return reply('⚠️ Message cité illisible.')
      const type = getContentType(inner)
      if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(type)) {
        return reply("⚠️ Ce n'est pas un média à vue unique.")
      }

      const buf = await avecTimeout(
        downloadMediaMessage(
          {
            key: {
              remoteJid: msg.key.remoteJid,
              id: id || msg.key.id,
              participant: qInfo?.participant || msg.key.participant || msg.key.remoteJid,
              fromMe: false
            },
            message: inner,
            messageTimestamp: Math.floor(Date.now() / 1000)
          },
          'buffer',
          {},
          { logger: console, reuploadRequest: sock.updateMediaMessage?.bind(sock) }
        )
      )

      const mType = type.replace('Message', '')
      await sock.sendMessage(jid, { [mType]: buf, caption: inner[type]?.caption || '' }, { quoted: msg })
    } catch (e) {
      console.error('Erreur .vv:', e?.message)
      await reply(`❌ Impossible de récupérer le média : ${e?.message || 'inconnue'}`)
    }
  }
};
