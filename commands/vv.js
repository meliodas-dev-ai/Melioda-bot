import { downloadMediaMessage, normalizeMessageContent, getContentType } from '@whiskeysockets/baileys';

export default {
  nom: 'vv',
  categorie: 'Media',
  desc: 'Débloquer une photo/vidéo à vue unique (Max 15Mo)',
  run: async ({ sock, jid, msg }) => {
    // 1. On récupère le message cité
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const targetMessage = quoted ? quoted : msg.message;

    if (!targetMessage) return;

    // 2. On déballe le conteneur "Vue unique" de manière agressive
    let normalizedMessage = normalizeMessageContent(targetMessage);
    
    // Parfois, le contenu est imbriqué plus profondément
    if (normalizedMessage?.viewOnceMessageV2) {
        normalizedMessage = normalizeMessageContent(normalizedMessage.viewOnceMessageV2.message);
    } else if (normalizedMessage?.viewOnceMessageV2Extension) {
        normalizedMessage = normalizeMessageContent(normalizedMessage.viewOnceMessageV2Extension.message);
    } else if (normalizedMessage?.viewOnceMessage) {
        normalizedMessage = normalizeMessageContent(normalizedMessage.viewOnceMessage.message);
    }

    if (!normalizedMessage) {
       return await sock.sendMessage(jid, { text: "⚠️ Impossible de lire le contenu du message." }, { quoted: msg });
    }

    const messageType = getContentType(normalizedMessage);
    const mediaTypes = ['imageMessage', 'videoMessage', 'audioMessage'];

    if (!mediaTypes.includes(messageType)) {
      return await sock.sendMessage(jid, { text: "⚠️ Répondez à une photo, vidéo ou audio à vue unique avec .vv" }, { quoted: msg });
    }

    try {
      // 🛑 SÉCURITÉ ANTI-CRASH RENDER (Max 15 Mo)
      const fileSize = normalizedMessage[messageType]?.fileLength;
      if (fileSize && Number(fileSize) > 15 * 1024 * 1024) {
        return await sock.sendMessage(jid, { text: "❌ Fichier trop lourd pour le serveur (Max 15 Mo)." }, { quoted: msg });
      }

      // 3. On reconstruit un objet WAMessage parfait pour le déchiffrement
      const fakeWAMessage = {
        key: {
          remoteJid: msg.key.remoteJid,
          id: msg.message?.extendedTextMessage?.contextInfo?.stanzaId || msg.key.id,
          participant: msg.message?.extendedTextMessage?.contextInfo?.participant || msg.key.participant || msg.key.remoteJid
        },
        message: normalizedMessage 
      };

      // 4. Téléchargement (Le paramètre reuploadRequest est crucial)
      const buffer = await downloadMediaMessage(
        fakeWAMessage,
        'buffer',
        {},
        { 
            logger: console, 
            reuploadRequest: sock.updateMediaMessage 
        }
      );

      // 5. Renvoi normal
      const type = messageType.replace('Message', '');
      await sock.sendMessage(jid, { [type]: buffer }, { quoted: msg });

    } catch (e) {
      console.error("Erreur .vv:", e);
      // On affiche l'erreur exacte pour comprendre si c'est toujours la clé qui manque
      await sock.sendMessage(jid, { text: `❌ Impossible de traiter le média.\nRaison: ${e.message}` }, { quoted: msg });
    }
  },
}
