import * as googleTTS from '@sefinek/google-tts-api';
import fs from 'fs';
import path from 'path';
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

    const timestamp = Date.now();
    // 🛑 CORRECTION : On utilise /tmp qui est toujours accessible en écriture
    const fichierMp3 = path.join('/tmp', `tts_temp_${timestamp}.mp3`);
    const fichierOgg = path.join('/tmp', `tts_temp_${timestamp}.ogg`);

    try {
      // 1. Récupérer l'URL de l'audio
      const audioUrl = googleTTS.getAudioUrl(texte, {
        lang: 'fr',
        slow: false,
        host: 'https://translate.google.com',
      });

      // 2. Télécharger l'audio
      const response = await fetch(audioUrl);
      if (!response.ok) throw new Error(`Erreur téléchargement: ${response.status}`);
      
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      
      // 3. Sauvegarder le fichier MP3 dans /tmp
      fs.writeFileSync(fichierMp3, buffer);
      
      // 4. Vérifier que le fichier existe et n'est pas vide
      if (!fs.existsSync(fichierMp3) || fs.statSync(fichierMp3).size === 0) {
        throw new Error("Le fichier audio téléchargé est vide.");
      }

      // 5. Convertir en OGG avec ffmpeg
      await execAsync(`ffmpeg -i "${fichierMp3}" -c:a libopus -b:a 32k -ar 48000 -ac 1 -y "${fichierOgg}"`);

      // 6. Envoyer la note vocale
      const audioBuffer = fs.readFileSync(fichierOgg);
      await sock.sendMessage(jid, { 
        audio: audioBuffer, 
        mimetype: 'audio/ogg; codecs=opus',
        ptt: true 
      }, { quoted: msg });

    } catch (e) {
      console.error("Erreur .tts:", e);
      await sock.sendMessage(jid, { 
        text: `❌ *Erreur TTS :*\n\n\`\`\`${e.message.substring(0, 500)}\`\`\`` 
      }, { quoted: msg });
    } finally {
      // Nettoyage dans /tmp
      if (fs.existsSync(fichierMp3)) fs.unlinkSync(fichierMp3);
      if (fs.existsSync(fichierOgg)) fs.unlinkSync(fichierOgg);
    }
  },
}
