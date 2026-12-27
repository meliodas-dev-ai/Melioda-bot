import fs from 'fs'
import os from 'os'
import path from 'path'
import { downloadMediaMessage, normalizeMessageContent, getContentType } from '@whiskeysockets/baileys'

const DOSSIER_VV = path.join(os.tmpdir(), 'cache_vv')
try { fs.mkdirSync(DOSSIER_VV, { recursive: true }) } catch {}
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

    const buffer = await downloadMediaMessage(
      { key: m.key, message: inner },
      'buffer',
      {},
      { logger: console, reuploadRequest: sock.updateMediaMessage?.bind(sock) }
    )

    const ext = type === 'imageMessage' ? 'jpg' : type === 'videoMessage' ? 'mp4' : 'ogg'
    const meta = { type, caption: inner[type]?.caption || '' }

    global.__vvCache.set(m.key.id, { ...meta, buffer })
    try {
      fs.writeFileSync(path.join(DOSSIER_VV, `${m.key.id}.${ext}`), buffer)
      fs.writeFileSync(path.join(DOSSIER_VV, `${m.key.id}.json`), JSON.stringify(meta))
    } catch {}
  } catch (e) {
    console.error('❌ Interception vv:', e?.message)
  }
}

import { t } from '../lib/langue.js'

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
      if (!quoted && !id) return reply(`⚠️ ${t('vv_utilise')}`)

      const avertissement = `\n\n⚠️ *${t('vv_avert')}*`

      // 1) Cache mémoire
      if (id && global.__vvCache?.has(id)) {
        const c = global.__vvCache.get(id)
        const mType = c.type.replace('Message', '')
        return await sock.sendMessage(jid, {
          [mType]: c.buffer,
          caption: (c.caption || '') + avertissement
        }, { quoted: msg })
      }

      // 2) Cache disque
      if (id) {
        const metaPath = path.join(DOSSIER_VV, `${id}.json`)
        if (fs.existsSync(metaPath)) {
          const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'))
          const ext = meta.type === 'imageMessage' ? 'jpg' : meta.type === 'videoMessage' ? 'mp4' : 'ogg'
          const fichier = path.join(DOSSIER_VV, `${id}.${ext}`)
          if (fs.existsSync(fichier)) {
            const buf = fs.readFileSync(fichier)
            const mType = meta.type.replace('Message', '')
            return await sock.sendMessage(jid, {
              [mType]: buf,
              caption: (meta.caption || '') + avertissement
            }, { quoted: msg })
          }
        }
      }

      // 3) Fallback direct
      if (!quoted) return reply(`⚠️ ${t("vv_introuvable")}`)
      const inner = deballer(quoted)
      if (!inner) return reply(`⚠️ ${t('erreur')}`)
      const type = getContentType(inner)
      if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(type)) {
        return reply("⚠️ ${t('__TRAD__Q2Ugbidlc3QgcGFzIHVuIG3DqWRpYSDDoCB2dWUgdW5pcXVlLg==__')}")
      }

      const buf = await downloadMediaMessage(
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

      const mType = type.replace('Message', '')
      await sock.sendMessage(jid, {
        [mType]: buf,
        caption: (inner[type]?.caption || '') + avertissement
      }, { quoted: msg })
    } catch (e) {
      console.error('Erreur .vv:', e?.message)
      await reply(`❌ ${t('__TRAD__SW1wb3NzaWJsZSBkZSByw6ljdXDDqXJlciBsZSBtw6lkaWE=__')} : ${e?.message || 'inconnue'}`)
    }
  }
}
