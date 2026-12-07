import { downloadMediaMessage, normalizeMessageContent, getContentType } from '@whiskeysockets/baileys';

export default {
  nom: 'vv',
  categorie: 'Media',
  desc: 'Débloquer une photo/vidéo à vue unique (Max 15Mo)',
  run: async ({ sock, jid, msg }) => {
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const targetMessage = quoted ? quoted : msg.message;

    if (!targetMessage) return;

    // Déballage du conteneur "Vue unique"
    let normalizedMessage = normalizeMessageContent(targetMessage);
    if (normalizedMessage?.viewOnceMessageV2) {
        normalizedMessage = normalizeMessageContent(normalizedMessage.viewOnceMessageV2.message);
    } else if (normalizedMessage?.viewOnceMessageV2Extension) {
        normalizedMessage = normalizeMessageContent(normalizedMessage.viewOnceMessageV2Extension.message);
    }

    if (!normalizedMessage) return;

    const messageType = getContentType(normalizedMessage);
    if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(messageType)) {
      return await sock.sendMessage(jid, { text: "⚠️ Répondez à une photo, vidéo ou audio à vue unique avec .vv" }, { quoted: msg });
    }

    try {
      const fileSize = normalizedMessage[messageType]?.fileLength;
      if (fileSize && Number(fileSize) > 15 * 1024 * 1024) {
        return await sock.sendMessage(jid, { text: "❌ Fichier trop lourd (Max 15 Mo)." }, { quoted: msg });
      }

      // Reconstruction EXACTE du message pour que reuploadRequest fonctionne
      const fakeWAMessage = {
        key: {
          remoteJid: msg.key.remoteJid,
          id: msg.message?.extendedTextMessage?.contextInfo?.stanzaId || msg.key.id,
          participant: msg.message?.extendedTextMessage?.contextInfo?.participant || msg.key.participant || msg.key.remoteJid
        },
        message: normalizedMessage 
      };

      // Téléchargement avec ré-upload forcé
      const buffer = await downloadMediaMessage(
        fakeWAMessage,
        'buffer',
        {},
        { 
            logger: console, 
            // C'est cette ligne qui force WhatsApp à renvoyer le lien manquant
            reuploadRequest: sock.updateMediaMessage 
        }
      );

      const type = messageType.replace('Message', '');
      await sock.sendMessage(jid, { [type]: buffer }, { quoted: msg });

    } catch (e) {
      console.error("Erreur .vv:", e);
      await sock.sendMessage(jid, { text: `❌ Erreur: ${e.message}` }, { quoted: msg });
    }
  },
}
