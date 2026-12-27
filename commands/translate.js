export default {
  nom: 'translate',
  categorie: 'Outils',
  desc: 'Traduire un texte : .translate fr Good morning',
  run: async ({ sock, jid, msg, args }) => {
    const liste = Array.isArray(args) ? args : String(args || '').split(/\s+/).filter(Boolean)
    if (liste.length < 2) {
      return sock.sendMessage(jid, { text: `⚠️ ${t('__TRAD__VXNhZ2UgOg==__')} .translate <langue> <texte>\nExemple : .translate fr Good morning` }, { quoted: msg })
    }
    const langue = liste[0].toLowerCase()
    const texte = liste.slice(1).join(' ')
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(langue)}&dt=t&q=${encodeURIComponent(texte)}`
      const rep = await fetch(url)
      const data = await rep.json()
      const traduit = Array.isArray(data?.[0]) ? data[0].map((x) => x?.[0] || '').join('') : ''
      if (!traduit) throw new Error('Traduction vide')
      await sock.sendMessage(jid, { text: `🌐 *Traduction (${langue}) :*\n\n${traduit}` }, { quoted: msg })
    } catch (e) {
      await sock.sendMessage(jid, { text: `❌ Traduction impossible : ${e?.message || 'erreur'}` }, { quoted: msg })
    }
  }
}
