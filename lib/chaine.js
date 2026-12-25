import config from '../config.js'
import { lire, ecrire } from './db.js'
import { numeroDe } from './groupe.js'

export const chaine = {
  jid: '120363405295718247@newsletter',
  nom: config.nomBot || 'MELIODAS BOT'
}

const chainesAAbonner = [
  'https://whatsapp.com/channel/0029Vb7EemV9cDDh7Uhr2i2b',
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
    console.log('⚠️ Abonnement impossible -', e?.message)
  }
}

export async function chargerChaines(sock) {
  try {
    const compte = numeroDe(sock.user?.id || '')
    if (!compte || dejaLance.has(compte)) return
    dejaLance.add(compte)

    chaine.nom = chaine.nom || config.nomBot || 'MELIODAS BOT'

    // 1ère chaîne (JID connu)
    await suivre(sock, chaine.jid).catch(() => {})

    // Chaînes 2, 3, 4 : résolution de l'invitation puis abonnement
    for (let i = 1; i < chainesAAbonner.length; i++) {
      try {
        const code = chainesAAbonner[i].split('/channel/')[1]
        if (!code) continue
        await new Promise((r) => setTimeout(r, 1200))
        console.log(`🔎 Recherche de la chaîne ${i + 1}…`, code)

        const meta = await Promise.race([
          sock.newsletterMetadata('invite', code),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 6000))
        ])

        if (meta?.id) {
          await suivre(sock, meta.id)
        } else {
          console.log(`⚠️ Chaîne ${i + 1} introuvable`)
        }
      } catch (e) {
        console.log(`⚠️ Erreur chaîne ${i + 1} -`, e?.message)
      }
    }
  } catch (e) {
    console.log('⚠️ chargerChaines -', e?.message)
  }
}
