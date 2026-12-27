import ytdl from 'yt-direct'

export default {
  nom: 'play',
  categorie: 'Music',
  desc: 'Télécharger une musique depuis YouTube (InnerTube, sans clé API)',
  run: async ({ sock, jid, msg, args }) => {
    const query = Array.isArray(args) ? args.join(' ').trim() : String(args || '').trim()
    if (!query) return sock.sendMessage(jid, { text: '⚠️ Usage : .play <titre ou lien YouTube>' }, { quoted: msg })

    try {
      await sock.sendMessage(jid, { text: `🔎 Recherche de « ${query} »…` }, { quoted: msg })

      let url = query
      if (!/youtu\.?be/.test(query)) {
        const rep = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, {
          signal: AbortSignal.timeout(12000),
          headers: { 'User-Agent': 'Mozilla/5.0' }
        })
        const html = await rep.text()
        const match = html.match(/\/watch\?v=([A-Za-z0-9_-]{11})/)
        if (!match) throw new Error('Aucun résultat trouvé')
        url = `https://www.youtube.com/watch?v=${match[1]}`
      }

      await sock.sendMessage(jid, { text: `⬇️ Téléchargement en cours…` }, { quoted: msg })

      const audio = await ytdl(url, { quality: 'audio', format: 'm4a' })
      const buffer = typeof audio?.download === 'function' ? await audio.download() : Buffer.from(audio)

      if (buffer.length > 25 * 1024 * 1024) {
        return sock.sendMessage(jid, { text: '⚠️ Fichier trop lourd (Max 25 Mo).' }, { quoted: msg })
      }

      await sock.sendMessage(jid, {
        audio: buffer,
        mimetype: 'audio/mp4'
      }, { quoted: msg })

      console.log('✅ .play envoyé')
    } catch (e) {
      console.error('❌ Erreur .play :', e?.message)
      await sock.sendMessage(jid, {
        text: `❌ Impossible de lire cette musique : ${e?.message || 'erreur inconnue'}`
      }, { quoted: msg }).catch(() => {})
    }
  }
}
