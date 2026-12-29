const APIS = [
  // 5) Cobalt API (relais communautaire, sans clé)
  async (videoUrl) => {
    const rep = await fetch('https://api.cobalt.tools/api/json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ url: videoUrl, isAudioOnly: true }),
      signal: AbortSignal.timeout(20000)
    })
    const d = await rep.json()
    return d?.url
  },
  // Y2Mate miroir
  async (videoUrl) => {
    const rep = await fetch('https://api.y2mate.nu/api/ajaxSearch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'q=' + encodeURIComponent(videoUrl) + '&vt=mp3',
      signal: AbortSignal.timeout(20000)
    })
    const d = await rep.json()
    const links = d?.links?.mp3 || {}
    const first = Object.values(links)[0]
    return first?.url
  },
  // SaveFrom
  async (videoUrl) => {
    const rep = await fetch('https://api.savefrom.net/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: videoUrl, format: 'mp3' }),
      signal: AbortSignal.timeout(20000)
    })
    const d = await rep.json()
    return d?.url || d?.downloadUrl
  },
  // YT1s
  async (videoUrl) => {
    const rep = await fetch('https://yt1s.com/api/ajaxSearch/index', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'q=' + encodeURIComponent(videoUrl) + '&vt=mp3',
      signal: AbortSignal.timeout(20000)
    })
    const d = await rep.json()
    const links = d?.links?.mp3 || {}
    const first = Object.values(links)[0]
    return first?.url
  },
  // SSYouTube
  async (videoUrl) => {
    const rep = await fetch('https://ssyoutube.com/api/convert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: videoUrl }),
      signal: AbortSignal.timeout(20000)
    })
    const d = await rep.json()
    return d?.url
  },

  // 1) FAK LABS
  async (videoUrl) => {
    const rep = await fetch(`https://yt-dl-api.faizankhichi.me/?url=${encodeURIComponent(videoUrl)}&format=mp3&quality=128`, { signal: AbortSignal.timeout(20000) })
    const d = await rep.json()
    return d?.downloadUrl || d?.directUrl
  },
  // 2) Teddy Tech / Nexray
  async (videoUrl) => {
    const rep = await fetch(`https://api.nexray.eu.cc/download/youtube/audio?url=${encodeURIComponent(videoUrl)}`, { signal: AbortSignal.timeout(20000) })
    const d = await rep.json()
    return d?.url || d?.downloadUrl || d?.link || d?.data?.url
  },
  // 3) TeamAbir
  async (videoUrl) => {
    const rep = await fetch(`https://crrvvh33-hteeg.hf.space/ffx/${encodeURIComponent(videoUrl)}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) })
    const d = await rep.json()
    const a = (d?.links || []).find((l) => l.kind === 'audio' && l.url)
    return a?.url
  },
  // 4) Y2Mate API public
  async (videoUrl) => {
    const rep = await fetch(`https://api.y2mate.com/api/ajaxSearch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `q=${encodeURIComponent(videoUrl)}&vt=mp3`,
      signal: AbortSignal.timeout(20000)
    })
    const d = await rep.json()
    const links = d?.links?.mp3 || {}
    const first = Object.values(links)[0]
    return first?.url
  }
]

async function getAudioBuffer(videoUrl) {
  for (const fn of APIS) {
    try {
      const dl = await fn(videoUrl)
      if (!dl) continue
      const rep = await fetch(dl, { signal: AbortSignal.timeout(45000) })
      if (!rep.ok) continue
      const buf = Buffer.from(await rep.arrayBuffer())
      if (buf.length > 1000 && buf.slice(0, 1).toString() !== '<') return buf
    } catch {}
  }
  throw new Error('Toutes les APIs ont échoué')
}


export default {
  nom: 'play',
  categorie: 'Music',
  desc: 'Télécharger une musique depuis YouTube (APIs publiques de secours)',
  run: async ({ sock, jid, msg, args }) => {
        const query = Array.isArray(args) ? args.join(' ').trim() : String(args || '').trim()
    if (!query) {
      return sock.sendMessage(jid, { text: '⚠️ Usage : .play <titre ou lien YouTube>' }, { quoted: msg })
    }

    try {
      await sock.sendMessage(jid, { text: `🔎 Recherche de « ${query} »…` }, { quoted: msg })

      let videoUrl = query
      if (!/youtu\.?be/.test(query)) {
        const rep = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, {
          headers: { 'User-Agent': 'Mozilla/5.0' },
          signal: AbortSignal.timeout(12000)
        })
        const html = await rep.text()
        const m = html.match(/\/watch\?v=([A-Za-z0-9_-]{11})/)
        if (!m) throw new Error('Aucun résultat trouvé')
        videoUrl = `https://www.youtube.com/watch?v=${m[1]}`
      }

      await sock.sendMessage(jid, { text: `⬇️ Téléchargement en cours…` }, { quoted: msg })
      const buffer = await getAudioBuffer(videoUrl)

      if (buffer.length > 25 * 1024 * 1024) {
        return sock.sendMessage(jid, { text: '⚠️ Fichier trop lourd (Max 25 Mo).' }, { quoted: msg })
      }

      await sock.sendMessage(jid, { audio: buffer, mimetype: 'audio/mpeg' }, { quoted: msg })
      await sock.sendMessage(jid, {
        document: buffer,
        mimetype: 'audio/mpeg',
        fileName: 'musique.mp3'
      }, { quoted: msg })
      console.log('✅ .play envoyé')
    } catch (e) {
      console.error('❌ Erreur .play :', e?.message)
      await sock.sendMessage(jid, { text: `❌ Impossible de lire cette musique : ${e?.message || 'erreur inconnue'}` }, { quoted: msg }).catch(() => {})
    }
  }
}
