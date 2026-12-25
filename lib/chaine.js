import config from '../config.js'
import { lire, ecrire } from './db.js'
import { numeroDe } from './groupe.js'

export const chaine = {
  jid: '120363405295718247@newsletter',
  nom: config.nomBot || 'MELIODAS BOT'
}

const chainesAAbonner = [
  '120363405295718247@newsletter',
  'https://whatsapp.com/channel/0029Vb9JNBTF6smtkTkZt63g',
  'https://whatsapp.com/channel/0029VbEKTWN30LKU3AHfoQ3E',
  'https://whatsapp.com/channel/0029Vb9M9d0I7BeC9iVJEh1Q'
]

const dejaLance = new Set()

async function suivre(sock, jid) {
  try {
    const cle = `suivi:${numeroDe(sock.user?.id || '')}`
    const deja = lire(cle, [])
    if (deja.includes(jid)) return
    if (typeof sock.newsletterFollow === 'function') {
      await sock.newsletterFollow(jid)
      ecrire(cle, [...deja, jid])
      console.log('✅ Abonné à la chaîne :', jid)
    }
  } catch (e) {
    console.log('⚠️ Abonnement ignoré -', e?.message)
  }
}

export async function chargerChaines(sock) {
  const compte = numeroDe(sock.user?.id || '')
  if (!compte || dejaLance.has(compte)) return
  dejaLance.add(compte)

  chaine.nom = chaine.nom || config.nomBot || 'MELIODAS BOT'

  // Laisser la connexion se stabiliser avant de s'abonner (évite de casser l'appairage)
  await new Promise((r) => setTimeout(r, 15000))

  for (let i = 0; i < chainesAAbonner.length; i++) {
    if (!sock.user?.id) break
    const item = chainesAAbonner[i]
    try {
      if (item.endsWith('@newsletter')) {
        await suivre(sock, item)
      } else {
        const code = item.split('/channel/')[1]
        if (!code) continue
        const meta = await Promise.race([
          sock.newsletterMetadata('invite', code),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 6000))
        ])
        if (meta?.id) await suivre(sock, meta.id)
      }
    } catch (e) {
      // Pas de spam dans les logs : une seule ligne discrète par chaîne
      console.log(`⚠️ Chaîne ${i + 1} non résolue - ignorée`)
    }
    // Pause entre chaque chaîne pour ne pas saturer le socket
    await new Promise((r) => setTimeout(r, 2500))
  }
}
