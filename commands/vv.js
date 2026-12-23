import { downloadMediaMessage, normalizeMessageContent, getContentType } from '@whiskeysockets/baileys';

export default {
  nom: 'vv',
  categorie: 'Media',
  desc: 'Débloquer une photo/vidéo à vue unique',
  run: async ({ sock, jid, msg }) => {
    const reply = (text) => sock.sendMessage(jid, { text }, { quoted: msg }).catch(() => {});

    try {
      const quotedInfo = msg.message?.extendedTextMessage?.contextInfo;
      const quoted = quotedInfo?.quotedMessage;
      const target = quoted ? quoted : msg.message;

      if (!target) return reply("⚠️ Réponds à une photo/vidéo vue unique avec .vv");

      // 1) On déblaie d'abord les wrappers viewOnce classiques
      let inner = normalizeMessageContent(target);
      if (inner?.viewOnceMessage) inner = normalizeMessageContent(inner.viewOnceMessage.message);
      if (inner?.viewOnceMessageV2) inner = normalizeMessageContent(inner.viewOnceMessageV2.message);
      if (inner?.viewOnceMessageV2Extension) inner = normalizeMessageContent(inner.viewOnceMessageV2Extension.message);

      // 2) Si normalizeMessageContent a tout aplati, on reprend target brut
      if (!inner) inner = target;

      const type = getContentType(inner);
      if (!type || !['imageMessage', 'videoMessage', 'audioMessage'].includes(type)) {
        return reply(`⚠️ Type non reconnu (${type || 'vide'}). Réponds bien à la photo "1" sans l'ouvrir.`);
      }

      const media = inner[type];

      // 3) On vérifie si c'est vraiment un viewOnce OU si le message a été cité directement
      const isViewOnce = Boolean(
        media?.viewOnce ||
        target?.viewOnceMessage ||
        target?.viewOnceMessageV2 ||
        target?.viewOnceMessageV2Extension
      );

      if (!isViewOnce && !media?.url && !media?.directPath) {
        return reply("⚠️ Ce message n'a plus de lien média (déjà ouvert ou expiré).");
      }

      // 4) Construction du fake message avec toutes les clés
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

      const buffer = await Promise.race([
        downloadMediaMessage(
          fakeMsg,
          'buffer',
          {},
          { logger: console, reuploadRequest: sock.updateMediaMessage }
        ),
        new Promise((_, rej) => setTimeout(() => rej(new Error('Délai dépassé (20s)')), 20000))
      ]);

      const mediaType = type.replace('Message', '');
      await sock.sendMessage(jid, {
        [mediaType]: buffer,
        caption: media?.caption || ''
      }, { quoted: msg });

    } catch (e) {
      console.error("Erreur .vv:", e?.message);
      await reply(`❌ Impossible de récupérer le média : ${e?.message || 'erreur inconnue'}`);
    }
  }
};
