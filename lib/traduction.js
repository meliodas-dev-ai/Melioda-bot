import { langue } from './langue.js'

const cache = new Map()

async function traduireTexte(texte, cible) {
  if (!texte || typeof texte !== 'string') return texte
  const cle = `${cible}:${texte}`
  if (cache.has(cle)) return cache.get(cle)

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(cible)}&dt=t&q=${encodeURIComponent(texte)}`
    const rep = await fetch(url, { signal: AbortSignal.timeout(5000) })
    if (!rep.ok) return texte
    const data = await rep.json()
    const traduit = Array.isArray(data?.[0]) ? data[0].map((x) => x?.[0] || '').join('') : texte
    if (traduit) cache.set(cle, traduit)
    return traduit || texte
  } catch {
    return texte
  }
}

export function installerTraduction(sock) {
  const original = sock.sendMessage.bind(sock)

  sock.sendMessage = async (jid, contenu, options) => {
    try {
      const cible = langue()
      if (cible && cible !== 'fr' && contenu && typeof contenu === 'object') {
        const copie = { ...contenu }
        if (typeof copie.text === 'string') {
          copie.text = await traduireTexte(copie.text, cible)
        }
        if (typeof copie.caption === 'string') {
          copie.caption = await traduireTexte(copie.caption, cible)
        }
        return original(jid, copie, options)
      }
    } catch {}
    return original(jid, contenu, options)
  }
}
