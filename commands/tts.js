import { textToSpeech } from 'text-to-speech-mp3';
import fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// On définit le chemin absolu vers ffmpeg
const FFMPEG_PATH = '/usr/bin/ffmpeg';

export default {
  nom: 'tts',
  categorie: 'Media',
  desc: 'Convertit un texte en message vocal',
  run: async ({ sock, jid, msg, args }) => {
    const texte = args.join(' ');
    if (!texte) {
      return await sock.sendMessage(jid, { text: "⚠️ Usage: .tts Bonjour comment ça va ?" }, { quoted: msg });
    }

    try {
      const fichierMp3 = `./tts_temp_${Date.now()}.mp3`;
      const fichierOgg = `./tts_temp_${Date.now()}.ogg`;
      
      await textToSpeech(texte, fichierMp3);

      // Utilisation du chemin absolu
      await execAsync(`${FFMPEG_PATH} -i "${fichierMp3}" -c:a libopus -b:a 32k -ar 48000 -ac 1 -y "${fichierOgg}"`);

      const buffer = fs.readFileSync(fichierOgg);
      
      await sock.sendMessage(jid, { 
        audio: buffer, 
        mimetype: 'audio/ogg; codecs=opus',
        ptt: true 
      }, { quoted: msg });

      fs.unlinkSync(fichierMp3);
      fs.unlinkSync(fichierOgg);

    } catch (e) {
      console.error("Erreur .tts:", e);
      await sock.sendMessage(jid, { text: "❌ Impossible de générer le message vocal." }, { quoted: msg });
    }
  },
}
