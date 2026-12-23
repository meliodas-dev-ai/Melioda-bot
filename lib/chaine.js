import config from '../config.js'
import { lire, ecrire } from './db.js'
import { numeroDe } from './groupe.js'

// On exporte "chaine" pour que style.js puisse l'utiliser pour l'habillage
export const chaine = { jid: null, nom: null }

// Liste des 4 chaînes auxquelles le bot doit s'abonner
const chainesAAbonner = [
  'https://whatsapp.com/channel/0029Vb7EemV9cDDh7Uhr2i2b', // Ta chaîne principale (Habillage + Abonnement)
  'https://whatsapp.com/channel/0029Vb9M9d0I7BeC9iVJEh1Q', // Nouvelle 1
  'https://whatsapp.com/channel/0029VbEKTWN30LKU3AHfoQ3E', // Nouvelle 2
  'https://whatsapp.com/channel/0029Vb9JNBTF6smtkTkZt63g'  // Nouvelle 3
]

async function suivre(sock, jid) {
  const cle = `suivi:${numeroDe(sock.user?.id || '')}`
  const deja = lire(cle, [])
  if (deja.includes(jid)) return
  try {
    await sock.newsletterFollow(jid)
    ecrire(cle, [...deja, jid])
    console.log('✅ Abonné à la chaîne :', jid)
  } catch (e) {
    console.log('⚠️ Abonnement impossible -', e.message)
  }
}

export async function chargerChaines(sock) {
  const jidPrincipal = '120363405295718247@newsletter';
  chaine.jid = jidPrincipal;
  chaine.nom = config.nomBot || 'MELIODAS BOT';
  console.log('📢 Chaîne principale :', chaine.nom, jidPrincipal);

  // 1) Abonnement direct à la chaîne principale
  await suivre(sock, jidPrincipal).catch(() => {});

  // 2) Tentative pour les 3 autres chaînes (sans bloquer)
  for (let i = 1; i < chainesAAbonner.length; i++) {
    try {
      const code = chainesAAbonner[i].split('/channel/')[1];
      console.log('🔎 Recherche de la chaîne ' + (i + 1) + '…', code);
      const meta = await Promise.race([
        sock.newsletterMetadata('invite', code),
        new Promise((_, rej) => setTimeout(() => rej(new Error('délai dépassé')), 5000)),
      ]);
      if (meta?.id) {
        await suivre(sock, meta.id).catch(() => {});
      }
    } catch (e) {
      console.log('⚠️ Erreur sur la chaîne ' + (i + 1) + ' -', e.message);
    }
  }
}