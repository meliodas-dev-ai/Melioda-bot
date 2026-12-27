export default {
  nom: 'play',
  categorie: 'Music',
  desc: 'Télécharger une musique depuis YouTube (API publique avec secours)',
  run: async ({ sock, jid, msg, args }) => {
    const query = Array.isArray(args) ? args.join(' ').trim() : String(args || '').trim()
    if (!query) {
      return sock.sendMessage(jid, { text: '⚠️ Usage : .play <titre ou lien YouTube>' }, { quoted: msg })
    }

    try {
      await sock.sendMessage(jid, { text: `🔎 Recherche de « ${query} »…` }, { quoted: msg })

      // Étape 1 : Recherche de la vidéo (via Teddy Tech)
      let videoUrl = null
      let title = 'Audio'

      const match = query.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([A-Za-z0-9_-]{11})/)
      if (match) {
        videoUrl = `https://www.youtube.com/watch?v=${match[1]}`
      } else {
        const searchUrl = `https://api.nexray.eu.cc/search/youtube?q=${encodeURIComponent(query)}`
        const searchRep = await fetch(searchUrl, { signal: AbortSignal.timeout(15000) })
        if (!searchRep.ok) throw new Error(`Recherche HTTP ${searchRep.status}`)
        const searchData = await searchRep.json()
        const results = searchData?.results || searchData?.data || searchData?.videos || []
        const first = Array.isArray(results) ? results[0] : null
        if (!first) throw new Error('Aucun résultat trouvé')
        videoUrl = first.url || first.link || first.videoUrl || `https://www.youtube.com/watch?v=${first.id || first.videoId}`
        title = first.title || first.name || 'Audio'
      }

      await sock.sendMessage(jid, { text: `⬇️ Téléchargement de *${title}*…` }, { quoted: msg })

      // Étape 2 : Téléchargement audio (FAK LABS en priorité, Teddy Tech en secours)
      let audioUrl = null

      // Tentative 1 : FAK LABS (liens valides 3h, plus fiable) [citation:2][citation:6]
      try {
        const fakUrl = `https://yt-dl-api.faizankhichi.me/?url=${encodeURIComponent(videoUrl)}&format=mp3&quality=128`
        const fakRep = await fetch(fakUrl, { signal: AbortSignal.timeout(20000) })
        if (fakRep.ok) {
          const fakData = await fakRep.json()
          audioUrl = fakData?.downloadUrl || fakData?.directUrl
          if (fakData?.title) title = fakData.title
        }
      } catch {}

      // Tentative 2 : Teddy Tech (si FAK LABS échoue)
      if (!audioUrl) {
        try {
          const teddyUrl = `https://api.nexray.eu.cc/download/youtube/audio?url=${encodeURIComponent(videoUrl)}`
          const teddyRep = await fetch(teddyUrl, { signal: AbortSignal.timeout(20000) })
          if (teddyRep.ok) {
            const teddyData = await teddyRep.json()
            audioUrl = teddyData?.url || teddyData?.downloadUrl || teddyData?.link
          }
        } catch {}
      }

      if (!audioUrl) throw new Error('Aucun lien audio valide trouvé')

      // Étape 3 : Récupération du fichier audio
      const audioRep = await fetch(audioUrl, { signal: AbortSignal.timeout(45000) })
      if (!audioRep.ok) throw new Error(`Audio HTTP ${audioRep.status}`)
      const buffer = Buffer.from(await audioRep.arrayBuffer())

      if (buffer.length > 25 * 1024 * 1024) {
        return sock.sendMessage(jid, { text: '⚠️ Fichier trop lourd (Max 25 Mo).' }, { quoted: msg })
      }

      await sock.sendMessage(jid, {
        audio: buffer,
        mimetype: 'audio/mpeg'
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
