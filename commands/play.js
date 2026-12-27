export default {
  nom: 'play',
  categorie: 'Music',
  desc: 'Télécharger une musique depuis YouTube (API publique sans clé)',
  run: async ({ sock, jid, msg, args }) => {
    const query = Array.isArray(args) ? args.join(' ').trim() : String(args || '').trim()
    if (!query) {
      return sock.sendMessage(jid, { text: '⚠️ Usage : .play <titre ou lien YouTube>' }, { quoted: msg })
    }

    try {
      await sock.sendMessage(jid, { text: `🔎 Recherche de « ${query} »…` }, { quoted: msg })

      // 1) Recherche via l'API Teddy Tech (paramètre q=, pas query=)
      const searchUrl = `https://api.nexray.eu.cc/search/youtube?q=${encodeURIComponent(query)}`
      const searchRep = await fetch(searchUrl, { signal: AbortSignal.timeout(15000) })
      if (!searchRep.ok) throw new Error(`Recherche HTTP ${searchRep.status}`)
      const searchData = await searchRep.json()

      // Extraire le premier résultat vidéo (plusieurs formats possibles)
      const results = searchData?.results || searchData?.data || searchData?.videos || searchData?.result || []
      const first = Array.isArray(results) ? results[0] : null
      if (!first) throw new Error('Aucun résultat trouvé')

      const videoUrl = first.url || first.link || first.videoUrl || first.uri || `https://www.youtube.com/watch?v=${first.id || first.videoId}`
      const title = first.title || first.name || 'Audio'

      await sock.sendMessage(jid, { text: `⬇️ Téléchargement de *${title}*…` }, { quoted: msg })

      // 2) Téléchargement audio via l'API Teddy Tech
      const downloadUrl = `https://api.nexray.eu.cc/download/youtube/audio?url=${encodeURIComponent(videoUrl)}`
      const dlRep = await fetch(downloadUrl, { signal: AbortSignal.timeout(45000) })
      if (!dlRep.ok) throw new Error(`Téléchargement HTTP ${dlRep.status}`)

      const dlData = await dlRep.json()
      const audioUrl = dlData?.url || dlData?.downloadUrl || dlData?.link || dlData?.data?.url || dlData?.result?.url
      if (!audioUrl) throw new Error('Lien audio introuvable')

      // 3) Récupérer le fichier audio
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
