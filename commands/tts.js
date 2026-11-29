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
      // Étape 1 : Génération du MP3
      await textToSpeech(texte, fichierMp3);

      // Étape 2 : Conversion avec ffmpeg
      await execAsync(`ffmpeg -i "${fichierMp3}" -c:a libopus -b:a 32k -ar 48000 -ac 1 -y "${fichierOgg}"`);

      // Étape 3 : Envoi
      const buffer = fs.readFileSync(fichierOgg);
      await sock.sendMessage(jid, { 
        audio: buffer, 
        mimetype: 'audio/ogg; codecs=opus',
        ptt: true 
      }, { quoted: msg });

    } catch (e) {
      // 🛑 ASTUCE : On envoie l'erreur détaillée directement sur WhatsApp !
      const erreurDetaillee = e.message || e.toString();
      await sock.sendMessage(jid, { 
        text: `❌ *Erreur TTS détectée :*\n\n\`\`\`${erreurDetaillee}\`\`\`\n\n_Copier ce message pour le développeur._` 
      }, { quoted: msg });
      
    } finally {
      if (fs.existsSync(fichierMp3)) fs.unlinkSync(fichierMp3);
      if (fs.existsSync(fichierOgg)) fs.unlinkSync(fichierOgg);
    }
  },
}
