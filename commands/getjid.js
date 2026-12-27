export default {
  nom: 'getjid',
  categorie: 'Owner',
  desc: 'Récupérer le JID d’une chaîne WhatsApp à partir de son lien : .getjid <lien ou code>',
  run: async ({ sock, jid, msg, args }) => {
    const texte = Array.isArray(args) ? args.join(' ').trim() : String(args || '').trim()
    if (!texte) {
      return sock.sendMessage(
        jid,
        { text: `⚠️ ${t('__TRAD__VXNhZ2UgOg==__')} .getjid <lien ou code>\nExemple : .getjid https://whatsapp.com/channel/0029Vb9JNBTF6smtkTkZt63g` },
        { quoted: msg }
      )
    }

    // Extraire le code d'invitation
    let code = texte
    if (texte.includes('/channel/')) code = texte.split('/channel/')[1].split(/[?/#]/)[0]
    code = code.trim()

    if (!/^[A-Za-z0-9_-]{10,}$/.test(code)) {
      return sock.sendMessage(jid, { text: '⚠️ Code ou lien de chaîne invalide.' }, { quoted: msg })
    }

    await sock.sendMessage(jid, { text: `🔎 Recherche du JID pour : ${code}` }, { quoted: msg }).catch(() => {})

    const essais = []

    // 1) newsletterMetadata('invite', code)
    try {
      if (typeof sock.newsletterMetadata === 'function') {
        const meta = await Promise.race([
          sock.newsletterMetadata('invite', code),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 6000))
        ])
        if (meta?.id) {
          return sock.sendMessage(jid, { text: `✅ JID trouvé :\n\`${meta.id}\`\n\nNom : ${meta.name || 'inconnu'}` }, { quoted: msg })
        }
        essais.push('invite: réponse vide')
      }
    } catch (e) {
      essais.push('invite: ' + (e?.message || 'erreur'))
    }

    // 2) Fallback : newsletterMetadata('jid', code)
    try {
      if (typeof sock.newsletterMetadata === 'function') {
        const meta = await Promise.race([
          sock.newsletterMetadata('jid', code),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 6000))
        ])
        if (meta?.id) {
          return sock.sendMessage(jid, { text: `✅ JID trouvé (jid) :\n\`${meta.id}\`\n\nNom : ${meta.name || 'inconnu'}` }, { quoted: msg })
        }
        essais.push('jid: réponse vide')
      }
    } catch (e) {
      essais.push('jid: ' + (e?.message || 'erreur'))
    }

    // 3) Fallback HTTP (web.whatsapp.com redirige parfois vers le JID)
    try {
      const rep = await fetch(`https://web.whatsapp.com/channel/${encodeURIComponent(code)}`, { redirect: 'manual' })
      const loc = rep.headers.get('location') || ''
      const m = loc.match(/(\d{15,})/)
      if (m) {
        return sock.sendMessage(jid, { text: `✅ JID trouvé (web) :\n\`${m[1]}@newsletter\`` }, { quoted: msg })
      }
      essais.push('web: status ' + rep.status)
    } catch (e) {
      essais.push('web: ' + (e?.message || 'erreur'))
    }

    await sock.sendMessage(
      jid,
      { text: `❌ JID introuvable pour ${code}.\n\nDétails :\n• ${essais.join('\n• ')}` },
      { quoted: msg }
    )
  }
}
