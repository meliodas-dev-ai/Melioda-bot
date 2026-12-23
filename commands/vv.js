import { downloadMediaMessage, normalizeMessageContent, getContentType } from '@whiskeysockets/baileys';

export default {
  nom: 'vv',
  categorie: 'Media',
  desc: 'Débloquer une photo/vidéo à vue unique',
  run: async ({ sock, jid, msg }) => {
    const quotedInfo = msg.message?.extendedTextMessage?.contextInfo;
    const quoted = quotedInfo?.quotedMessage;
    const target = quoted ? quoted : msg.message;

    if (!target) {
      return await sock.sendMessage(jid, { text: "⚠️ Réponds à une photo/vidéo vue unique avec .vv" }, { quoted: msg });
    }

    // Déballage complet (toutes les versions de view-once)
    let inner = target;
    for (let i = 0; i < 3; i++) {
      inner = normalizeMessageContent(inner);
      if (!inner) break;
      if (inner.viewOnceMessage) inner = inner.viewOnceMessage.message;
      else if (inner.viewOnceMessageV2) inner = inner.viewOnceMessageV2.message;
      else if (inner.viewOnceMessageV2Extension) inner = inner.viewOnceMessageV2Extension.message;
      else break;
    }
    inner = normalizeMessageContent(inner);

    if (!inner) {
      return await sock.sendMessage(jid, { text: "⚠️ Contenu introuvable." }, { quoted: msg });
    }

    const type = getContentType(inner);
    if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(type)) {
      return await sock.sendMessage(jid, { text: "⚠️ Ce n'est pas un média à vue unique." }, { quoted: msg });
    }

    try {
      // Construction du message avec les clés complètes du message cité
      const fakeMsg = {
        key: {
          remoteJid: msg.key.remoteJid,
          id: quotedInfo?.stanzaId || msg.key.id,
          participant: quotedInfo?.participant || msg.key.participant || msg.key.remoteJid,
          fromMe: false
        },
        message: inner,
        messageTimestamp: Math.floor(Date.now() / 1000)
      };

      // Téléchargement avec reuploadRequest (force WhatsApp à renvoyer l'URL)
      const buffer = await downloadMediaMessage(
        fakeMsg,
        'buffer',
        {},
        {
          logger: console,
          reuploadRequest: sock.updateMediaMessage
        }
      );

      const mediaType = type.replace('Message', '');
      await sock.sendMessage(jid, {
        [mediaType]: buffer,
        caption: inner[type]?.caption || ''
      }, { quoted: msg });

    } catch (e) {
      console.error("Erreur .vv:", e?.message);
      await sock.sendMessage(jid, {
        text: `❌ Impossible de récupérer le média : ${e?.message || 'erreur inconnue'}`
      }, { quoted: msg });
    }
  }
};
