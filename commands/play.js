const PIPED_INSTANCES = [
  'https://pipedapi.kavin.rocks',
  'https://pipedapi.adminforge.de',
  'https://api.piped.private.coffee',
  'https://pipedapi.drgns.space',
  'https://pipedapi.ducks.party',
  'https://pipedapi.leptons.xyz',
  'https://pipedapi.r4fo.com',
  'https://piped-api.lunar.icu',
  'https://pipedapi.ngn.tf',
  'https://pipedapi.astartes.nl'
]

const INVIDIOUS_INSTANCES = [
  'https://inv.nadeko.net',
  'https://invidious.nerdvpn.de',
  'https://yt.chocolatemoo53.com',
  'https://invidious.f5.si',
  'https://inv.tux.pizza',
  'https://invidious.privacyredirect.com',
  'https://iv.melmac.space',
  'https://invidious.lunar.icu'
]

async function rechercherVideo(query) {
  // 1) Lien direct
  const match = query.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([A-Za-z0-9_-]{11})/)
  if (match) return { url: `https://www.youtube.com/watch?v=${match[1]}`, title: 'Audio' }

  // 2) Piped
  for (const base of PIPED_INSTANCES) {
    try {
      const rep = await fetch(`${base}/search?q=${encodeURIComponent(query)}&filter=videos`, { signal: AbortSignal.timeout(8000) })
      if (!rep.ok) continue
      const data = await rep.json()
      const items = data?.items || []
      const first = items.find((i) => i.url?.includes('watch?v='))
      if (first) {
        const id = first.url.split('watch?v=')[1]?.split('&')[0]
        if (id) return { url: `https://www.youtube.com/watch?v=${id}`, title: first.title || 'Audio' }
      }
    } catch {}
  }

  // 3) Invidious
  for (const base of INVIDIOUS_INSTANCES) {
    try {
      const rep = await fetch(`${base}/api/v1/search?q=${encodeURIComponent(query)}&type=video`, { signal: AbortSignal.timeout(8000) })
      if (!rep.ok) continue
      const data = await rep.json()
      const first = Array.isArray(data) ? data.find((v) => v.videoId) : null
      if (first) return { url: `https://www.youtube.com/watch?v=${first.videoId}`, title: first.title || 'Audio' }
    } catch {}
  }

  throw new Error('Aucun résultat trouvé')
}

async function getAudioBuffer(videoUrl) {
  // 1) FAK LABS
  try {
    const apiUrl = `https://yt-dl-api.faizankhichi.me/?url=${encodeURIComponent(videoUrl)}&format=mp3&quality=128`
    const rep = await fetch(apiUrl, { signal: AbortSignal.timeout(20000) })
    if (rep.ok) {
      const data = await rep.json()
      const dl = data?.downloadUrl
      if (dl) {
        const audioRep = await fetch(dl, { signal: AbortSignal.timeout(45000) })
        if (audioRep.ok) return { buffer: Buffer.from(await audioRep.arrayBuffer()), title: data.title }
      }
    }
  } catch {}

  // 2) Teddy Tech
  try {
    const apiUrl = `https://api.nexray.eu.cc/download/youtube/audio?url=${encodeURIComponent(videoUrl)}`
    const rep = await fetch(apiUrl, { signal: AbortSignal.timeout(20000) })
    if (rep.ok) {
      const data = await rep.json()
      const dl = data?.url || data?.downloadUrl || data?.link
      if (dl) {
        const audioRep = await fetch(dl, { signal: AbortSignal.timeout(45000) })
        if (audioRep.ok) return { buffer: Buffer.from(await audioRep.arrayBuffer()), title: data.title }
      }
    }
  } catch {}

  // 3) Piped audioStreams
  for (const base of PIPED_INSTANCES) {
    try {
      const id = videoUrl.split('watch?v=')[1]?.split('&')[0]
      if (!id) continue
      const rep = await fetch(`${base}/streams/${id}`, { signal: AbortSignal.timeout(8000) })
      if (!rep.ok) continue
      const data = await rep.json()
      const audios = (data.audioStreams || []).filter((a) => a.url)
      if (!audios.length) continue
      audios.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))
      const audioRep = await fetch(audios[0].url, { signal: AbortSignal.timeout(45000) })
      if (audioRep.ok) return { buffer: Buffer.from(await audioRep.arrayBuffer()), title: data.title }
    } catch {}
  }

  throw new Error('Aucun lien audio valide')
}

export default {
  nom: 'play',
  categorie: 'Music',
  desc: 'Télécharger une musique depuis YouTube (multi-sources de secours)',
  run: async ({ sock, jid, msg, args }) => {
    const query = Array.isArray(args) ? args.join(' ').trim() : String(args || '').trim()
    if (!query) return sock.sendMessage(jid, { text: '⚠️ Usage : .play <titre ou lien YouTube>' }, { quoted: msg })

    try {
      await sock.sendMessage(jid, { text: `🔎 Recherche de « ${query} »…` }, { quoted: msg })
      const { url, title } = await rechercherVideo(query)
      await sock.sendMessage(jid, { text: `⬇️ Téléchargement de *${title}*…` }, { quoted: msg })
      const { buffer } = await getAudioBuffer(url)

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
