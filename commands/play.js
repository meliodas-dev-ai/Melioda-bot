import fs from 'fs'
import os from 'os'
import path from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)

const INVIDIOUS = [
  'https://inv.nadeko.net',
  'https://invidious.nerdvpn.de',
  'https://invidious.f5.si',
  'https://inv.tux.pizza'
]

export default {
  nom: 'play',
  categorie: 'Music',
  desc: 'Télécharger une musique depuis YouTube (yt-dlp via Invidious)',
  run: async ({ sock, jid, msg, args }) => {
    const query = Array.isArray(args) ? args.join(' ').trim() : String(args || '').trim()
    if (!query) return sock.sendMessage(jid, { text: '⚠️ Usage : .play <titre ou lien YouTube>' }, { quoted: msg })

    const base = path.join(os.tmpdir(), `play_${Date.now()}`)

    try {
      await sock.sendMessage(jid, { text: `🔎 Recherche de « ${query} »…` }, { quoted: msg })

      // 1) Trouver l'ID vidéo
      let videoId = null
      const m = query.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([A-Za-z0-9_-]{11})/)
      if (m) videoId = m[1]
      else {
        const rep = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, {
          signal: AbortSignal.timeout(12000),
          headers: { 'User-Agent': 'Mozilla/5.0' }
        })
        const html = await rep.text()
        const match = html.match(/\/watch\?v=([A-Za-z0-9_-]{11})/)
        if (match) videoId = match[1]
      }
      if (!videoId) throw new Error('Aucun résultat trouvé')

      await sock.sendMessage(jid, { text: `⬇️ Téléchargement en cours…` }, { quoted: msg })

      // 2) Tenter yt-dlp avec différents clients YouTube
      const clients = ['android', 'ios', 'tv', 'web_safari', 'mweb']
      let success = false

      for (const client of clients) {
        try {
          await execFileAsync('yt-dlp', [
            '--no-playlist',
            '--extractor-args', `youtube:player_client=${client}`,
            '-x',
            '--audio-format', 'mp3',
            '--audio-quality', '128K',
            '--max-filesize', '25M',
            '-o', `${base}.%(ext)s`,
            `https://www.youtube.com/watch?v=${videoId}`
          ], { timeout: 90000, maxBuffer: 10 * 1024 * 1024 })

          const dossier = path.dirname(base)
          const prefixe = path.basename(base)
          const fichiers = fs.readdirSync(dossier).filter((f) => f.startsWith(prefixe))
          const audio = fichiers.find((f) => f.endsWith('.mp3')) || fichiers[0]
          if (audio) {
            const buffer = fs.readFileSync(path.join(dossier, audio))
            await sock.sendMessage(jid, { audio: buffer, mimetype: 'audio/mpeg' }, { quoted: msg })
            console.log(`✅ .play envoyé (client ${client})`)
            success = true
            break
          }
        } catch {}
      }

      if (!success) throw new Error('Tous les clients YouTube ont échoué')

    } catch (e) {
      console.error('❌ Erreur .play :', e?.message)
      await sock.sendMessage(jid, {
        text: `❌ Impossible de lire cette musique : ${e?.message || 'erreur inconnue'}`
      }, { quoted: msg }).catch(() => {})
    } finally {
      try {
        const dossier = path.dirname(base)
        const prefixe = path.basename(base)
        for (const f of fs.readdirSync(dossier)) {
          if (f.startsWith(prefixe)) fs.rmSync(path.join(dossier, f), { force: true })
        }
      } catch {}
    }
  }
}
