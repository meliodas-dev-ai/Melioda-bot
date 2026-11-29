import { textToSpeech } from 'text-to-speech-mp3';
import fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export default {
  nom: 'tts',
  categorie: 'Media',
  desc: 'Convertit un texte en message vocal',
  run: async ({ sock, jid, msg, args }) => {
    const texte = args.join(' ');
    if (!texte) {
      return await sock.sendMessage(jid, { text: "⚠️ Usage: .tts Bonjour comment ça va ?" }, { quoted: msg });
    }

    const fichierMp3 = `./tts_temp_${Date.now()}.mp3`;
    const fichierOgg = `./tts_temp_${Date.now()}.ogg`;

    try {
      console.log(`[TTS] Texte reçu: "${texte}"`);
      console.log(`[TTS] Génération du MP3...`);
      
      // 1. Génération du MP3
      await textToSpeech(texte, fichierMp3);
      console.log(`[TTS] MP3 généré avec succès.`);

      // 2. Conversion avec ffmpeg
      console.log(`[TTS] Conversion en OGG avec ffmpeg...`);
      const { stderr } = await execAsync(`ffmpeg -i "${fichierMp3}" -c:a libopus -b:a 32k -ar 48000 -ac 1 -y "${fichierOgg}"`);
      if (stderr) console.log(`[TTS] ffmpeg stderr: ${stderr}`);
      console.log(`[TTS] Conversion réussie.`);

      // 3. Envoi
      const buffer = fs.readFileSync(fichierOgg);
      await sock.sendMessage(jid, { 
        audio: buffer, 
        mimetype: 'audio/ogg; codecs=opus',
        ptt: true 
      }, { quoted: msg });
      console.log(`[TTS] Message vocal envoyé !`);

    } catch (e) {
      // On affiche l'erreur complète dans les logs Render
      console.error("[TTS] ERREUR DÉTAILLÉE:", e);
      await sock.sendMessage(jid, { text: `❌ Erreur TTS. Regarde les logs Render pour plus de détails.` }, { quoted: msg });
    } finally {
      // Nettoyage
      if (fs.existsSync(fichierMp3)) fs.unlinkSync(fichierMp3);
      if (fs.existsSync(fichierOgg)) fs.unlinkSync(fichierOgg);
    }
  },
}
