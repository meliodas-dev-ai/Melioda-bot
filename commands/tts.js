import { textToSpeech } from 'text-to-speech-mp3';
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

    // Utiliser un chemin absolu basé sur le dossier actuel
    const timestamp = Date.now();
    const dossierCourant = process.cwd();
    
    // La bibliothèque ajoute .mp3 elle-même, donc on ne met pas l'extension ici
    const fichierMp3SansExt = path.join(dossierCourant, `tts_temp_${timestamp}`);
    const fichierMp3 = `${fichierMp3SansExt}.mp3`;
    const fichierOgg = path.join(dossierCourant, `tts_temp_${timestamp}.ogg`);

    try {
      // 1. Générer le MP3
      await textToSpeech(texte, fichierMp3SansExt);

      // 2. VÉRIFIER que le fichier existe vraiment avant ffmpeg
      if (!fs.existsSync(fichierMp3)) {
        throw new Error(`Le fichier MP3 n'a pas été créé. Vérifie la connexion à Google TTS.`);
      }

      // 3. Convertir avec ffmpeg (chemins absolus)
      await execAsync(`ffmpeg -i "${fichierMp3}" -c:a libopus -b:a 32k -ar 48000 -ac 1 -y "${fichierOgg}"`);

      // 4. Lire et envoyer
      const buffer = fs.readFileSync(fichierOgg);
      await sock.sendMessage(jid, { 
        audio: buffer, 
        mimetype: 'audio/ogg; codecs=opus',
        ptt: true 
      }, { quoted: msg });

    } catch (e) {
      console.error("Erreur .tts:", e);
      // Envoyer l'erreur détaillée sur WhatsApp
      const erreurDetaillee = e.message || e.toString();
      await sock.sendMessage(jid, { 
        text: `❌ *Erreur TTS :*\n\n\`\`\`${erreurDetaillee.substring(0, 500)}\`\`\`` 
      }, { quoted: msg });
    } finally {
      // Nettoyage
      if (fs.existsSync(fichierMp3)) fs.unlinkSync(fichierMp3);
      if (fs.existsSync(fichierOgg)) fs.unlinkSync(fichierOgg);
    }
  },
}
