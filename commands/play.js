import fs from 'fs'
import os from 'os'
import path from 'path'
import { execFile } from 'child_process'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)

export default {
  nom: 'play',
  categorie: 'Music',
  desc: 'Télécharger et envoyer une musique depuis YouTube : .play <titre ou lien>',
  run: async ({ sock, jid, msg, args }) => {
    const query = Array.isArray(args) ? args.join(' ').trim() : String(args || '').trim()
    if (!query) {
      return sock.sendMessage(
        jid,
        { text: '⚠️ Usage : .play <titre ou lien YouTube>\nExemple : .play Fally Ipupa Aime moi' },
        { quoted: msg }
      )
    }

    const base = path.join(os.tmpdir(), `play_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`)

    try {
      await sock.sendMessage(jid, { text: `🔎 Recherche de « ${query} »…` }, { quoted: msg })

      const cible = /^https?:\/\//i.test(query) ? query : `ytsearch1:${query}`
      const { stdout } = await execFileAsync(
        'yt-dlp',
        [
          '--no-playlist',
          '--cookies', path.join(process.cwd(), 'youtube_cookies.txt'),
          '--skip-download',
          '--print', '%(id)s|||%(title)s|||%(duration)s|||%(duration_string)s',
          cible
        ],
        { timeout: 30000, maxBuffer: 10 * 1024 * 1024 }
      )

      const ligne = String(stdout || '').trim().split('\n')[0]
      if (!ligne || !ligne.includes('|||')) {
        throw new Error('Aucun résultat trouvé')
      }

      const [id, titre, dureeSec, dureeTxt] = ligne.split('|||')
      const duree = Number(dureeSec || 0)

      if (duree > 900) {
        return sock.sendMessage(
          jid,
          { text: `⚠️ Musique trop longue (${dureeTxt || duree + 's'}). Maximum 15 minutes.` },
          { quoted: msg }
        )
      }

      await sock.sendMessage(
        jid,
        { text: `⬇️ Téléchargement de *${titre}* (${dureeTxt || duree + 's'})…` },
        { quoted: msg }
      )

      await execFileAsync(
        'yt-dlp',
        [
          '--no-playlist',
          '--cookies', path.join(process.cwd(), 'youtube_cookies.txt'),
          '-x',
          '--audio-format', 'mp3',
          '--audio-quality', '128K',
          '--max-filesize', '25M',
          '-o', `${base}.%(ext)s`,
          `https://www.youtube.com/watch?v=${id}`
        ],
        { timeout: 90000, maxBuffer: 10 * 1024 * 1024 }
      )

      const dossier = path.dirname(base)
      const prefixe = path.basename(base)
      const fichiers = fs.readdirSync(dossier).filter((f) => f.startsWith(prefixe))
      const fichierAudio = fichiers.find((f) => f.endsWith('.mp3')) || fichiers[0]

      if (!fichierAudio) {
        throw new Error('Fichier audio introuvable après téléchargement')
      }

      const chemin = path.join(dossier, fichierAudio)
      const buffer = fs.readFileSync(chemin)

      await sock.sendMessage(
        jid,
        {
          audio: buffer,
          mimetype: 'audio/mpeg'
        },
        { quoted: msg }
      )

      console.log(`✅ .play envoyé : ${titre}`)
    } catch (e) {
      console.error('❌ Erreur .play :', e?.message)
      const erreur =
        e?.killed || /timeout/i.test(e?.message || '')
          ? '⏱️ Délai dépassé lors du téléchargement.'
          : `❌ Impossible de lire cette musique : ${e?.message || 'erreur inconnue'}`
      await sock.sendMessage(jid, { text: erreur }, { quoted: msg }).catch(() => {})
    } finally {
      try {
        const dossier = path.dirname(base)
        const prefixe = path.basename(base)
        for (const f of fs.readdirSync(dossier)) {
          if (f.startsWith(prefixe)) {
            fs.rmSync(path.join(dossier, f), { force: true })
          }
        }
      } catch {}
    }
  }
}
