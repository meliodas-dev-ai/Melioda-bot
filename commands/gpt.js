export default {
  nom: 'gpt',
  categorie: 'IA',
  desc: 'Poser une question à l’IA : .gpt <question>',
  run: async ({ sock, jid, msg, args }) => {
    const question = Array.isArray(args) ? args.join(' ').trim() : String(args || '').trim()
    if (!question) {
      return sock.sendMessage(
        jid,
        { text: '🤖 Usage : .gpt <ta question>\nExemple : .gpt Explique-moi la photosynthèse simplement.' },
        { quoted: msg }
      )
    }

    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) {
      return sock.sendMessage(
        jid,
        { text: '⚠️ Clé IA manquante. Ajoute la variable GROQ_API_KEY dans Hostless.' },
        { quoted: msg }
      )
    }

    await sock.sendMessage(jid, { text: '🤖 Réflexion en cours…' }, { quoted: msg }).catch(() => {})

    try {
      const rep = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          messages: [
            {
              role: 'system',
              content: 'Tu es MELIODAS MD, un assistant WhatsApp utile, direct et amical. Réponds en français dans la langue de l’utilisateur, de façon concise (max 8 lignes).'
            },
            { role: 'user', content: question }
          ],
          temperature: 0.7,
          max_tokens: 512
        })
      })

      const data = await rep.json()
      if (!rep.ok) {
        throw new Error(data?.error?.message || `Erreur API (${rep.status})`)
      }

      const texte = data?.choices?.[0]?.message?.content?.trim()
      if (!texte) throw new Error('Réponse vide')

      await sock.sendMessage(
        jid,
        { text: `🤖 *MELIODAS IA*\n\n${texte}` },
        { quoted: msg }
      )
    } catch (e) {
      console.error('❌ Erreur .gpt :', e?.message)
      await sock.sendMessage(
        jid,
        { text: `❌ IA indisponible : ${e?.message || 'erreur inconnue'}` },
        { quoted: msg }
      ).catch(() => {})
    }
  }
}
