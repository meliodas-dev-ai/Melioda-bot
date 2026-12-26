const COMPORTEMENTS = {
  1: {
    nom: 'Général',
    system: 'Tu es MELIODAS MD, un assistant WhatsApp utile, direct et amical. Réponds dans la langue de l’utilisateur, de façon claire et concise (max 8 lignes).'
  },
  2: {
    nom: 'Prof',
    system: 'Tu es un professeur patient. Explique étape par étape, avec des exemples simples, comme à un débutant. Structure ta réponse en points numérotés.'
  },
  3: {
    nom: 'Dev',
    system: 'Tu es un développeur senior. Donne toujours du code propre dans un bloc ```langage```, puis explique brièvement ce que fait le code. Signale les pièges et donne une alternative si utile.'
  },
  4: {
    nom: 'Créatif',
    system: 'Tu es un écrivain créatif. Réponds avec imagination : histoires, poèmes, dialogues, métaphores. Sois expressif mais concis (max 20 lignes).'
  },
  5: {
    nom: 'Court',
    system: 'Tu réponds de manière ultra concise : une à deux phrases maximum, droit au but, sans introduction ni conclusion.'
  },
  6: {
    nom: 'Traducteur',
    system: 'Tu es un traducteur professionnel. Traduis le texte reçu dans la langue demandée (par défaut : français). Ne donne que la traduction, sans commentaire.'
  }
}

async function appelerIA(question, mode) {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) throw new Error('Clé GROQ_API_KEY manquante dans Hostless')

  const config = COMPORTEMENTS[mode] || COMPORTEMENTS[1]

  const rep = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: config.system },
        { role: 'user', content: question }
      ],
      temperature: mode === 5 ? 0.2 : 0.7,
      max_tokens: mode === 4 ? 700 : 512
    })
  })

  const data = await rep.json()
  if (!rep.ok) throw new Error(data?.error?.message || `Erreur API (${rep.status})`)
  const texte = data?.choices?.[0]?.message?.content?.trim()
  if (!texte) throw new Error('Réponse vide')
  return { texte, nom: config.nom }
}

export default {
  nom: 'gpt',
  categorie: 'IA',
  desc: 'IA multi-modes : .gpt1 général, .gpt2 prof, .gpt3 dev, .gpt4 créatif, .gpt5 court, .gpt6 traducteur',
  run: async ({ sock, jid, msg, args, commande }) => {
    // Détecter le mode depuis le nom de commande (.gpt, .gpt1, .gpt2…)
    let mode = 1
    const match = String(commande || 'gpt').match(/gpt(\d*)/i)
    if (match && match[1]) mode = Number(match[1]) || 1

    const question = Array.isArray(args) ? args.join(' ').trim() : String(args || '').trim()
    if (!question) {
      return sock.sendMessage(
        jid,
        {
          text: `🤖 *MELIODAS IA — modes disponibles*\n\n` +
                `• .gpt1 <texte> → Général\n` +
                `• .gpt2 <texte> → Prof (explications pas à pas)\n` +
                `• .gpt3 <texte> → Dev (code + explication)\n` +
                `• .gpt4 <texte> → Créatif (histoires, poèmes)\n` +
                `• .gpt5 <texte> → Court (1–2 phrases)\n` +
                `• .gpt6 <langue> <texte> → Traduction`
        },
        { quoted: msg }
      )
    }

    await sock.sendMessage(jid, { text: '🤖 Réflexion en cours…' }, { quoted: msg }).catch(() => {})

    try {
      const { texte, nom } = await appelerIA(question, mode)
      await sock.sendMessage(
        jid,
        { text: `🤖 *MELIODAS IA — mode ${nom}*\n\n${texte}` },
        { quoted: msg }
      )
    } catch (e) {
      console.error(`❌ Erreur .gpt${mode} :`, e?.message)
      await sock.sendMessage(
        jid,
        { text: `❌ IA indisponible : ${e?.message || 'erreur inconnue'}` },
        { quoted: msg }
      ).catch(() => {})
    }
  }
}
