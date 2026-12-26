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
    // Silencieux : une seule ligne discrète, sans spam
    console.log('⚠️ Chaîne ignorée -', e?.message?.slice(0, 80))
  }
}

export async function chargerChaines(sock) {
  const compte = numeroDe(sock.user?.id || '')
  if (!compte || dejaLance.has(compte)) return
  dejaLance.add(compte)

  chaine.nom = chaine.nom || config.nomBot || 'MELIODAS BOT'
  await new Promise((r) => setTimeout(r, 10000))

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
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 5000))
        ])
        if (meta?.id) await suivre(sock, meta.id)
      }
    } catch {
      // Silencieux : pas de spam dans les logs
    }
    await new Promise((r) => setTimeout(r, 2000))
  }
}
