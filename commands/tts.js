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
    const fichierOgg = path.join('/tmp', `tts_temp_${timestamp}.ogg`);
    const listeFichiersMp3 = [];

    try {
      // 1. Découper le texte en morceaux de 190 caractères maximum
      const morceaux = [];
      for (let i = 0; i < texte.length; i += 190) {
        morceaux.push(texte.substring(i, i + 190));
      }

      // 2. Télécharger chaque morceau
      for (let i = 0; i < morceaux.length; i++) {
        const audioUrl = googleTTS.getAudioUrl(morceaux[i], {
          lang: 'fr',
          slow: false,
          host: 'https://translate.google.com',
        });

        const response = await fetch(audioUrl);
        if (!response.ok) throw new Error(`Erreur téléchargement morceau ${i}`);
        
        const arrayBuffer = await response.arrayBuffer();
        const fichierMp3 = path.join('/tmp', `tts_temp_${timestamp}_${i}.mp3`);
        fs.writeFileSync(fichierMp3, Buffer.from(arrayBuffer));
        listeFichiersMp3.push(fichierMp3);
      }

      // 3. Créer un fichier texte listant tous les MP3 pour ffmpeg
      const listeConcat = path.join('/tmp', `tts_liste_${timestamp}.txt`);
      const contenuListe = listeFichiersMp3.map(f => `file '${f}'`).join('\n');
      fs.writeFileSync(listeConcat, contenuListe);

      // 4. Concaténer tous les MP3 et convertir en OGG en une seule commande
      await execAsync(`ffmpeg -f concat -safe 0 -i "${listeConcat}" -c:a libopus -b:a 32k -ar 48000 -ac 1 -y "${fichierOgg}"`);

      // 5. Envoyer la note vocale finale
      const audioBuffer = fs.readFileSync(fichierOgg);
      await sock.sendMessage(jid, { 
        audio: audioBuffer, 
        mimetype: 'audio/mp4',
        ptt: false 
      },
      { document: audioBuffer, mimetype: 'audio/mpeg', fileName: 'tts.mp3' }, { quoted: msg });

    } catch (e) {
      console.error("Erreur .tts:", e);
      await sock.sendMessage(jid, { 
        text: `❌ *Erreur TTS :*\n\n\`\`\`${e.message.substring(0, 300)}\`\`\`` 
      }, { quoted: msg });
    } finally {
      // Nettoyage
      listeFichiersMp3.forEach(f => { if (fs.existsSync(f)) fs.unlinkSync(f); });
      const listeConcat = path.join('/tmp', `tts_liste_${timestamp}.txt`);
      if (fs.existsSync(listeConcat)) fs.unlinkSync(listeConcat);
      if (fs.existsSync(fichierOgg)) fs.unlinkSync(fichierOgg);
    }
  },
}
