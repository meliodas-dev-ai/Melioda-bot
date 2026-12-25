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

async function suivre(sock, jid) {
  try {
    const cle = `suivi:${numeroDe(sock.user?.id || '')}`
    const deja = lire(cle, [])
    if (deja.includes(jid)) return

    if (typeof sock.newsletterFollow === 'function') {
      await sock.newsletterFollow(jid)
    } else {
      console.log('⚠️ newsletterFollow introuvable')
      return
    }
    ecrire(cle, [...deja, jid])
    console.log('✅ Abonné à la chaîne :', jid)
  } catch (e) {
    console.log('⚠️ Abonnement impossible -', e?.message)
  }
}

const rechercheFaite = new Set()

export async function chargerChaines(sock) {
  const idSock = numeroDe(sock.user?.id || '')
  if (!idSock || rechercheFaite.has(idSock)) return
  rechercheFaite.add(idSock)
  chaine.nom = chaine.nom || config.nomBot || 'MELIODAS BOT'
  await suivre(sock, chaine.jid).catch(() => {})

  for (let i = 1; i < chainesAAbonner.length; i++) {
    try {
      const code = chainesAAbonner[i].split('/channel/')[1]
      if (!code) continue
      console.log(`🔎 Recherche de la chaîne ${i + 1}…`, code)
      await new Promise((r) => setTimeout(r, 1500))
      const meta = await Promise.race([
        sock.newsletterMetadata('invite', code),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 6000))
      ])
      if (meta?.id) await suivre(sock, meta.id)
    } catch (e) {
      console.log(`⚠️ Erreur chaîne ${i + 1} -`, e?.message)
    }
  }
}
