const MODES = [
  [1, 'Général'], [2, 'Prof'], [3, 'Dev'], [4, 'Créatif'], [5, 'Court'],
  [6, 'Traducteur'], [7, 'Méchant'], [8, 'Orgueilleux'], [9, 'Anime'],
  [10, 'Pirate'], [11, 'Robot'], [12, 'Coach sportif'], [13, 'Psychologue'],
  [14, 'Mafieux'], [15, 'Poète'], [16, 'Rappeur'], [17, 'Vieux sage'],
  [18, 'Dramatique'], [19, 'Sarcastique'], [20, 'Bébé'], [21, 'Grand-mère'],
  [22, 'Commercial'], [23, 'Avocat'], [24, 'Médecin'], [25, 'Astronaute'],
  [26, 'Hacker'], [27, 'Chef cuisinier'], [28, 'Pilote'], [29, 'Footballeur'],
  [30, 'Moine'], [31, 'Vampire'], [32, 'Zombie'], [33, 'Extraterrestre'],
  [34, 'Détective'], [35, 'Policier'], [36, 'Juge'], [37, 'Journaliste'],
  [38, 'Écrivain'], [39, 'Philosophie'], [40, 'Scientifique'], [41, 'Comique'],
  [42, 'Motivateur'], [43, 'Pessimiste'], [44, 'Optimiste'], [45, 'Paranoïaque'],
  [46, 'Timide'], [47, 'Hypocondriaque'], [48, 'Nostalgique'], [49, 'Surréaliste'],
  [50, 'Miroir']
]

export default {
  nom: 'iamenu',
  categorie: 'IA',
  desc: 'Afficher tous les modes IA disponibles (.gpt1 à .gpt50)',
  run: async ({ sock, jid, msg }) => {
    const lignes = MODES.map(([n, nom]) => `║ ◈ .gpt${n} → ${nom}`).join('\n')

    const texte =
`╭━━━⟢〔 🤖 *𝐌ᴇɴᴜ 𝐈𝐀* 〕
┃
┃ Choisis ton style de réponse avec .gpt1 à .gpt50 :
┃
${lignes}
┃
┃ 💡 Exemple : .gpt7 Bonjour (mode méchant)
╰━━━━━━━━━━━━━━━━━━━━━━

> ⚡ ᴘᴏᴡᴇʀᴇᴅ ʙʏ 𒋲 𝐌𝚵𝐋𝐈𝐎𝐃𝚫𝐒 𝐃𝚵𝐕 ⚡ 𝐓𝚵𝐂𝐇`

    await sock.sendMessage(jid, { text: texte }, { quoted: msg })
  }
}
