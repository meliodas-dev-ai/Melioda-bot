export default {
  nom: 'ip',
  categorie: 'Outils',
  desc: 'Infos sur une adresse IP : .ip 8.8.8.8',
  run: async ({ sock, jid, msg, args }) => {
    const liste = Array.isArray(args) ? args : String(args || '').split(/\s+/).filter(Boolean)
    const ip = liste[0]
    if (!ip) return sock.sendMessage(jid, { text: `⚠️ ${t('__TRAD__VXNhZ2UgOg==__')} .ip <adresse IP>` }, { quoted: msg })
    try {
      const rep = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,country,regionName,city,isp,org,as,query`)
      const d = await rep.json()
      if (d.status !== 'success') throw new Error('IP invalide')
      await sock.sendMessage(jid, { text: `🌍 *Infos IP :* ${d.query}\n\n• Pays : ${d.country}\n• Région : ${d.regionName}\n• Ville : ${d.city}\n• FAI : ${d.isp}\n• Org : ${d.org}\n• AS : ${d.as}` }, { quoted: msg })
    } catch (e) {
      await sock.sendMessage(jid, { text: `❌ ${e?.message || 'IP introuvable'}` }, { quoted: msg })
    }
  }
}
