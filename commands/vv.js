import { downloadMediaMessage, normalizeMessageContent, getContentType } from '@whiskeysockets/baileys';

export default {
  nom: 'vv',
  categorie: 'Media',
  desc: 'Débloquer une photo/vidéo à vue unique (Max 15Mo)',
  run: async ({ sock, jid, msg }) => {
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const targetMessage = quoted ? quoted : msg.message;

    if (!targetMessage) {
      return await sock.sendMessage(jid, { text: "⚠️ Répondez à un message à vue unique avec .vv" }, { quoted: msg });
    }

    // Déballage des différents conteneurs "Vue unique"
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

    const mediaContent = normalizedMessage[messageType];

    // Vérification : WhatsApp fournit-il encore le lien média ?
    if (!mediaContent?.url && !mediaContent?.directPath) {
      return await sock.sendMessage(jid, { 
        text: "⚠️ Impossible de récupérer ce média : WhatsApp ne fournit plus le lien (message déjà ouvert ou expiré)." 
      }, { quoted: msg });
    }

    try {
      const fileSize = mediaContent?.fileLength;
      if (fileSize && Number(fileSize) > 15 * 1024 * 1024) {
        return await sock.sendMessage(jid, { text: "❌ Fichier trop lourd (Max 15 Mo)." }, { quoted: msg });
      }

      const fakeWAMessage = {
        key: {
          remoteJid: msg.key.remoteJid,
          id: msg.message?.extendedTextMessage?.contextInfo?.stanzaId || msg.key.id,
          participant: msg.message?.extendedTextMessage?.contextInfo?.participant || msg.key.participant || msg.key.remoteJid
        },
        message: normalizedMessage
      };

      const buffer = await downloadMediaMessage(
        fakeWAMessage,
        'buffer',
        {},
        {
          logger: console,
          reuploadRequest: sock.updateMediaMessage
        }
      );

      const type = messageType.replace('Message', '');
      await sock.sendMessage(jid, { [type]: buffer, caption: mediaContent?.caption || '' }, { quoted: msg });

    } catch (e) {
      console.error("Erreur .vv:", e);
      if (e.message?.includes('No valid media URL')) {
        return await sock.sendMessage(jid, { 
          text: "❌ Média introuvable : WhatsApp ne fournit plus le lien pour ce message à vue unique." 
        }, { quoted: msg });
      }
      await sock.sendMessage(jid, { text: `❌ Erreur: ${e.message}` }, { quoted: msg });
    }
  },
}
