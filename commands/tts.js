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
    // 1. Récupérer le texte
    const texte = args.join(' ');
    if (!texte) {
      return await sock.sendMessage(jid, { text: "⚠️ Usage: .tts Bonjour comment ça va ?" }, { quoted: msg });
    }

    try {
      // 2. Générer l'audio (MP3)
      const fichierMp3 = `./tts_temp_${Date.now()}.mp3`;
      const fichierOgg = `./tts_temp_${Date.now()}.ogg`;
      
      await textToSpeech(texte, fichierMp3);

      // 3. Convertir le MP3 en OGG/Opus (format requis par WhatsApp)
      await execAsync(`ffmpeg -i "${fichierMp3}" -c:a libopus -b:a 32k -ar 48000 -ac 1 -y "${fichierOgg}"`);

      // 4. Lire le fichier converti et l'envoyer
      const buffer = fs.readFileSync(fichierOgg);
      
      await sock.sendMessage(jid, { 
        audio: buffer, 
        mimetype: 'audio/ogg; codecs=opus',
        ptt: true // TRÈS IMPORTANT : ptt: true pour que ça s'affiche comme un vocal
      }, { quoted: msg });

      // 5. Nettoyer les fichiers temporaires
      fs.unlinkSync(fichierMp3);
      fs.unlinkSync(fichierOgg);

    } catch (e) {
      console.error("Erreur .tts:", e);
      await sock.sendMessage(jid, { text: "❌ Impossible de générer le message vocal. Vérifie que ffmpeg est installé." }, { quoted: msg });
    }
  },
}
