import fs from 'fs'
import os from 'os'
import path from 'path'

const PIPED_INSTANCES = [
  'https://pipedapi.kavin.rocks',
  'https://pipedapi.leptons.xyz',
  'https://piped-api.lunar.icu',
  'https://pipedapi.r4fo.com',
  'https://pipedapi.ngn.tf'
]

async function chercherVideo(query) {
  // Si c'est un lien YouTube, on extrait l'ID
  const match = query.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([A-Za-z0-9_-]{11})/)
  if (match) return match[1]

  // Sinon, recherche via Piped
  for (const base of PIPED_INSTANCES) {
    try {
      const rep = await fetch(`${base}/search?q=${encodeURIComponent(query)}&filter=videos`, { signal: AbortSignal.timeout(8000) })
      if (!rep.ok) continue
      const data = await rep.json()
      const first = data?.items?.find((i) => i.url?.includes('watch?v='))
      if (first) {
        const id = first.url.split('watch?v=')[1]?.split('&')[0]
        if (id) return id
      }
    } catch {}
  }
  throw new Error('Aucun résultat trouvé')
}

async function getAudioUrl(videoId) {
  for (const base of PIPED_INSTANCES) {
    try {
      const rep = await fetch(`${base}/streams/${videoId}`, { signal: AbortSignal.timeout(8000) })
      if (!rep.ok) continue
      const data = await rep.json()
      const audios = (data.audioStreams || []).filter((a) => a.url)
      if (!audios.length) continue
      // Prendre le meilleur audio (M4A/AAC en priorité)
      audios.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))
      return { url: audios[0].url, title: data.title || 'audio', duration: data.duration || 0 }
    } catch {}
  }
  throw new Error('Impossible de récupérer le lien audio')
}

export default {
  nom: 'play',
  categorie: 'Music',
  desc: 'Télécharger une musique depuis YouTube via Piped (sans cookies)',
  run: async ({ sock, jid, msg, args }) => {
    const query = Array.isArray(args) ? args.join(' ').trim() : String(args || '').trim()
    if (!query) {
      return sock.sendMessage(jid, { text: '⚠️ Usage : .play <titre ou lien YouTube>' }, { quoted: msg })
    }

    try {
      await sock.sendMessage(jid, { text: `🔎 Recherche de « ${query} »…` }, { quoted: msg })

      const videoId = await chercherVideo(query)
      const { url, title, duration } = await getAudioUrl(videoId)

      if (duration > 900) {
        return sock.sendMessage(jid, { text: `⚠️ Musique trop longue (${Math.floor(duration / 60)} min). Max 15 min.` }, { quoted: msg })
      }

      await sock.sendMessage(jid, { text: `⬇️ Téléchargement de *${title}*…` }, { quoted: msg })

      const rep = await fetch(url, { signal: AbortSignal.timeout(30000) })
      if (!rep.ok) throw new Error(`HTTP ${rep.status}`)
      const buffer = Buffer.from(await rep.arrayBuffer())

      await sock.sendMessage(jid, {
        audio: buffer,
        mimetype: 'audio/mp4'
      }, { quoted: msg })

      console.log(`✅ .play envoyé : ${title}`)
    } catch (e) {
      console.error('❌ Erreur .play :', e?.message)
      await sock.sendMessage(jid, {
        text: `❌ Impossible de lire cette musique : ${e?.message || 'erreur inconnue'}`
      }, { quoted: msg }).catch(() => {})
    }
  }
}
