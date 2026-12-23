import { downloadMediaMessage, normalizeMessageContent, getContentType } from '@whiskeysockets/baileys';

export default {
  nom: 'vv',
  categorie: 'Media',
  desc: 'Débloquer une photo/vidéo à vue unique',
  run: async ({ sock, jid, msg }) => {
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const targetMessage = quoted ? quoted : msg.message;

    if (!targetMessage) {
      return await sock.sendMessage(jid, { text: "⚠️ Répondez à une photo/vidéo à vue unique avec .vv" }, { quoted: msg });
    }

    // On déballe tous les conteneurs possibles
    let normalized = normalizeMessageContent(targetMessage);
    if (normalized?.viewOnceMessageV2) normalized = normalizeMessageContent(normalized.viewOnceMessageV2.message);
    if (normalized?.viewOnceMessageV2Extension) normalized = normalizeMessageContent(normalized.viewOnceMessageV2Extension.message);
    if (normalized?.viewOnceMessage) normalized = normalizeMessageContent(normalized.viewOnceMessage.message);

    if (!normalized) {
      return await sock.sendMessage(jid, { text: "⚠️ Impossible de lire ce message." }, { quoted: msg });
    }

    const messageType = getContentType(normalized);
    if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(messageType)) {
      return await sock.sendMessage(jid, { text: "⚠️ Répondez à une photo, vidéo ou audio à vue unique avec .vv" }, { quoted: msg });
    }

    const media = normalized[messageType];

    try {
      // Construction d'un faux message complet avec toutes les clés nécessaires pour le déchiffrement
      const fakeWAMessage = {
        key: {
          remoteJid: msg.key.remoteJid,
          id: msg.message?.extendedTextMessage?.contextInfo?.stanzaId || msg.key.id,
          participant: msg.message?.extendedTextMessage?.contextInfo?.participant || msg.key.participant || msg.key.remoteJid,
          fromMe: false
        },
        message: normalized,
        messageTimestamp: Math.floor(Date.now() / 1000)
      };

      // On tente le téléchargement avec reuploadRequest (demande au serveur de renvoyer le média)
      const buffer = await downloadMediaMessage(
        fakeWAMessage,
        'buffer',
        {},
        {
          logger: console,
          reuploadRequest: sock.updateMediaMessage
        }
      );

      const type = messageType.replace('Message', ''); // imageMessage -> image
      await sock.sendMessage(jid, {
        [type]: buffer,
        caption: media?.caption || ''
      }, { quoted: msg });

    } catch (e) {
      console.error("Erreur .vv:", e?.message);
      
      // Deuxième tentative : parfois le message cité est incomplet, on essaie avec le message original
      try {
        if (quoted && msg.message) {
          const retryMsg = {
            key: msg.key,
            message: quoted,
            messageTimestamp: Math.floor(Date.now() / 1000)
          };
          const buffer2 = await downloadMediaMessage(
            retryMsg,
            'buffer',
            {},
            { logger: console, reuploadRequest: sock.updateMediaMessage }
          );
          const type2 = messageType.replace('Message', '');
          return await sock.sendMessage(jid, { [type2]: buffer2, caption: media?.caption || '' }, { quoted: msg });
        }
      } catch (e2) {
        console.error("Erreur .vv (retry):", e2?.message);
      }

      await sock.sendMessage(jid, {
        text: `❌ Impossible de récupérer le média : ${e?.message || 'lien expiré'}`
      }, { quoted: msg });
    }
  },
};
