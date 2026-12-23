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

      // Déballage récursif
      let inner = target;
      for (let i = 0; i < 4; i++) {
        inner = normalizeMessageContent(inner);
        if (!inner) break;
        if (inner.viewOnceMessage) inner = inner.viewOnceMessage.message;
        else if (inner.viewOnceMessageV2) inner = inner.viewOnceMessageV2.message;
        else if (inner.viewOnceMessageV2Extension) inner = inner.viewOnceMessageV2Extension.message;
        else break;
      }
      inner = normalizeMessageContent(inner);
      if (!inner) return reply("⚠️ Contenu introuvable.");

      const type = getContentType(inner);
      if (!['imageMessage', 'videoMessage', 'audioMessage'].includes(type)) {
        return reply("⚠️ Ce n'est pas un média à vue unique.");
      }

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

      // Timeout de 20s pour éviter de bloquer le bot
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
        caption: inner[type]?.caption || ''
      }, { quoted: msg });

    } catch (e) {
      console.error("Erreur .vv:", e?.message);
      await reply(`❌ Impossible de récupérer le média : ${e?.message || 'erreur inconnue'}`);
    }
  }
};
