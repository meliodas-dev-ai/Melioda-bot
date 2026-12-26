export default {
  nom: 'crypto',
  categorie: 'Outils',
  desc: 'Prix d’une cryptomonnaie : .crypto bitcoin',
  run: async ({ sock, jid, msg, args }) => {
    const liste = Array.isArray(args) ? args : String(args || '').split(/\s+/).filter(Boolean)
    const coin = (liste[0] || 'bitcoin').toLowerCase()
    try {
      const rep = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(coin)}&vs_currencies=usd,eur`)
      const d = await rep.json()
      if (!d?.[coin]) throw new Error('Crypto introuvable')
      const p = d[coin]
      await sock.sendMessage(jid, { text: `💰 *${coin}*\n\n• USD : $${p.usd}\n• EUR : €${p.eur}` }, { quoted: msg })
    } catch (e) {
      await sock.sendMessage(jid, { text: `❌ ${e?.message || 'Introuvable'}` }, { quoted: msg })
    }
  }
}
