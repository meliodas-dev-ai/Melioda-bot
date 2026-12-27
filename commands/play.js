export default {
  nom: 'play',
  categorie: 'Music',
  desc: 'Télécharger une musique depuis YouTube (recherche multi-méthode + FAK LABS)',
  run: async ({ sock, jid, msg, args }) => {
    const query = Array.isArray(args) ? args.join(' ').trim() : String(args || '').trim()
    if (!query) {
      return sock.sendMessage(jid, { text: '⚠️ Usage : .play <titre ou lien YouTube>' }, { quoted: msg })
    }

    try {
      await sock.sendMessage(jid, { text: `🔎 Recherche de « ${query} »…` }, { quoted: msg })

      let videoUrl = null
      let title = 'Audio'

      // 1) Si c'est déjà un lien YouTube
      const match = query.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([A-Za-z0-9_-]{11})/)
      if (match) {
        videoUrl = `https://www.youtube.com/watch?v=${match[1]}`
      } else {
        // 2) Recherche via l'API Piped (instances mises à jour)
        const PIPED = [
          'https://pipedapi.kavin.rocks',
          'https://pipedapi.adminforge.de',
          'https://api.piped.private.coffee',
          'https://pipedapi.drgns.space',
          'https://pipedapi.ducks.party'
        ]
        for (const base of PIPED) {
          try {
            const rep = await fetch(`${base}/search?q=${encodeURIComponent(query)}&filter=videos`, { signal: AbortSignal.timeout(8000) })
            if (!rep.ok) continue
            const data = await rep.json()
            const items = data?.items || []
            const first = items.find((i) => i.url?.includes('watch?v='))
            if (first) {
              const id = first.url.split('watch?v=')[1]?.split('&')[0]
              if (id) {
                videoUrl = `https://www.youtube.com/watch?v=${id}`
                title = first.title || 'Audio'
                break
              }
            }
          } catch {}
        }

        // 3) Fallback : recherche via Invidious
        if (!videoUrl) {
          const INVIDIOUS = [
            'https://inv.nadeko.net',
            'https://invidious.nerdvpn.de',
            'https://yt.chocolatemoo53.com'
          ]
          for (const base of INVIDIOUS) {
            try {
              const rep = await fetch(`${base}/api/v1/search?q=${encodeURIComponent(query)}&type=video`, { signal: AbortSignal.timeout(8000) })
              if (!rep.ok) continue
              const data = await rep.json()
              const first = Array.isArray(data) ? data.find((v) => v.videoId) : null
              if (first) {
                videoUrl = `https://www.youtube.com/watch?v=${first.videoId}`
                title = first.title || 'Audio'
                break
              }
            } catch {}
          }
        }
      }

      if (!videoUrl) throw new Error('Aucun résultat trouvé')

      await sock.sendMessage(jid, { text: `⬇️ Téléchargement de *${title}*…` }, { quoted: msg })

      // 4) Téléchargement via FAK LABS (liens valides 3h)
      const apiUrl = `https://yt-dl-api.faizankhichi.me/?url=${encodeURIComponent(videoUrl)}&format=mp3&quality=128`
      const rep = await fetch(apiUrl, { signal: AbortSignal.timeout(20000) })
      if (!rep.ok) throw new Error(`API HTTP ${rep.status}`)
      const data = await rep.json()

      const downloadUrl = data?.downloadUrl
      if (!downloadUrl) throw new Error('Lien audio introuvable')

      const audioRep = await fetch(downloadUrl, { signal: AbortSignal.timeout(45000) })
      if (!audioRep.ok) throw new Error(`Audio HTTP ${audioRep.status}`)
      const buffer = Buffer.from(await audioRep.arrayBuffer())

      if (buffer.length > 25 * 1024 * 1024) {
        return sock.sendMessage(jid, { text: '⚠️ Fichier trop lourd (Max 25 Mo).' }, { quoted: msg })
      }

      await sock.sendMessage(jid, { audio: buffer, mimetype: 'audio/mpeg' }, { quoted: msg })
      console.log(`✅ .play envoyé : ${title}`)

    } catch (e) {
      console.error('❌ Erreur .play :', e?.message)
      await sock.sendMessage(jid, { text: `❌ Impossible de lire cette musique : ${e?.message || 'erreur inconnue'}` }, { quoted: msg }).catch(() => {})
    }
  }
}
