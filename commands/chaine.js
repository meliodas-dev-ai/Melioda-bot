import { chaine, chargerChaines } from '../lib/chaine.js'

export default {
  nom: 'chaine',
  run: async ({ sock, jid }) => {
    const ok = await chargerChaines(sock)
    await sock.sendMessage(jid, {
      text: ok ? `📢 Chaîne trouvée : ${chaine.nom}` : "⚠️ Chaîne introuvable. Regarde le message d'erreur dans Termux.",
    })
  },
}
