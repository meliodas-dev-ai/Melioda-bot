import makeWASocket, { Browsers, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, makeCacheableSignalKeyStore } from '@whiskeysockets/baileys'
import pino from 'pino'
import fs from 'fs'
import path from 'path'
import { pathToFileURL } from 'url'
import { chargerChaines } from './chaine.js'
import config from '../config.js'
import { contexte, lire, ecrire, effacer } from './db.js'
import { habiller } from './style.js'
import { traduire } from './langue.js'
import { verifierAcces } from './acces.js'
import { brancherEvenements } from './evenements.js'
import { mongoActif, lireDoc, ecrireDoc, supprimerDoc, supprimerPrefixe, listerCreds } from './stockage.js'
import { useMongoAuthState } from './authMongo.js'

let versionCache = null
const DOSSIER = (process.env.DATA_DIR || '.') + '/sessions'
const MAX_EN_ATTENTE = 20
const INTERDITES = new Set(['shutdown.js', 'restart.js', 'setbanner.js', 'systeminfo.js'])
const MON_ID = String(process.env.SERVEUR_ID || '1')
const sessions = new Map()
const commandes = new Map()

export async function chargerCommandes() {
  for (const f of fs.readdirSync('commands').filter((f) => f.endsWith('.js') && !INTERDITES.has(f))) {
    try {
      const mod = await import(pathToFileURL(path.resolve('commands', f)).href)
      const cmd = mod.default
      commandes.set(cmd.nom, cmd)
      for (const a of cmd.alias || []) commandes.set(a, cmd)
    } catch (e) {
      console.log('❌ Commande ignorée :', f, '-', e.message)
    }
  }
  console.log('📦 Commandes chargées :', new Set([...commandes.values()].map((c) => c.nom)).size)
}

function supprimer(numero) {
  const e = sessions.get(numero)
  sessions.delete(numero)
  try {
    e?.sock.end(undefined)
  } catch {}
  fs.rmSync(path.join(DOSSIER, numero), { recursive: true, force: true })
  if (mongoActif()) { supprimerPrefixe(`auth|${numero}|`).catch(() => {}); supprimerDoc(`affect|${numero}`).catch(() => {}) }
  effacer(numero)
  console.log('🗑️ Session supprimée :', numero)
}

async function estLiee(numero) {
  try {
    if (mongoActif()) {
      const creds = await lireDoc(`auth|${numero}|creds`)
      return creds?.registered === true
    }
    const creds = JSON.parse(fs.readFileSync(path.join(DOSSIER, numero, 'creds.json'), 'utf8'))
    return creds.registered === true
  } catch {
    return false
  }
}

async function demarrer(numero, avecCode = false) {
  if (process.env.SERVEUR_TELEGRAM === 'oui') {
    console.log('⛔ Session WhatsApp ignorée sur le serveur Telegram :', numero)
    return null
  }
  const { state, saveCreds } = mongoActif()
    ? await useMongoAuthState(numero)
    : await useMultiFileAuthState(path.join(DOSSIER, numero))
  if (!versionCache) {
    try { versionCache = (await fetchLatestBaileysVersion()).version } catch { versionCache = [2, 3000, 1023000000] }
  }
  const version = versionCache
  const sock = makeWASocket({
    browser: avecCode ? Browsers.ubuntu('Chrome') : Browsers.android('14'),
    version,
    auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' })) },
    logger: pino({ level: 'silent' }),
    syncFullHistory: false,
    shouldSyncHistoryMessage: () => false,
    markOnlineOnConnect: false,
    emitOwnEvents: false,
    generateHighQualityLinkPreview: false,
    connectTimeoutMs: 30000,
    keepAliveIntervalMs: 15000,
    retryRequestDelayMs: 500,
    defaultQueryTimeoutMs: 30000,
  })
  if (avecCode) {
    // Attendre que le socket soit réellement en état de connexion
    await new Promise((resolve) => {
      let done = false;
      const finish = () => { if (!done) { done = true; resolve(); } };
      const timer = setTimeout(finish, 15000);
      sock.ev.on('connection.update', (update) => {
        if (update.connection === 'connecting' || update.qr) {
          clearTimeout(timer);
          finish();
        }
      });
    });

    // Attendre un court instant pour laisser le handshake se terminer
    await new Promise((r) => setTimeout(r, 1500));

    try {
      const code = await sock.requestPairingCode(numero);
      console.log('🔑 Code appairage généré:', code);
      return code;
    } catch (e) {
      console.log('⚠️ Erreur requestPairingCode:', e?.message);
      throw e;
    }
  }
  const entree = { sock, state, connecte: false }
  sessions.set(numero, entree)

  const surEvenement = sock.ev.on.bind(sock.ev)
  sock.ev.on = (evt, fn) => surEvenement(evt, (...a) => contexte.run({ compte: numero }, () => fn(...a)))
  const envoi = sock.sendMessage.bind(sock)
  sock.sendMessage = (j, c, o) => envoi(j, habiller(traduire(j, c)), o)

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'open') {
      if (mongoActif()) lireDoc(`affect|${numero}`).then((a) => {
        if (a && String(a) !== MON_ID && sessions.get(numero) === entree) {
          console.log('✂️ Session coupée ici (rattachée à un autre serveur) :', numero)
          sessions.delete(numero)
          try { sock.end(undefined) } catch {}
        }
      }).catch(() => {})
      entree.connecte = true
      if (lire('mode', null) === null) ecrire('mode', { prive: true })
      console.log('✅ Session connectée :', numero)
      console.log('🕐 Prêt à', new Date().toLocaleTimeString('fr-FR'))
      sock.sendPresenceUpdate('available').catch(() => {})
    }
    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode
      console.log('🔌 Fermeture socket', numero, 'code:', code)

      if ([401, 403, 408, 411, 440, 409].includes(code)) {
      console.log('🛑 Arrêt session', numero, 'code:', code);
      try { sessions.delete(numero); } catch {}
      return;
    }
        console.log('🛑 Arrêt session', numero, 'code:', code)
        try { sessions.delete(numero) } catch {}
        return
      }

      if (code === 515) {
        setTimeout(() => demarrer(numero, false).catch(() => {}), 2000)
        return
      }

      // Délai long pour éviter la boucle qui tue le serveur
      const ancienne = sessions.get(numero)
      if (ancienne?.sock) {
        try { ancienne.sock.ev.removeAllListeners() } catch {}
        try { ancienne.sock.end(undefined) } catch {}
      }
      sessions.delete(numero)
      setTimeout(() => demarrer(numero, false).catch(() => {}), 15000)
    }
  })

  brancherEvenements(sock, config)

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0]
    if (!msg?.message) return
    const jid = msg.key.remoteJid
    const texte = (
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text ||
      msg.message.imageMessage?.caption ||
      ''
    ).trim()
    if (!texte.startsWith(config.prefix)) return
    const [nom, ...args] = texte.slice(config.prefix.length).trim().split(/\s+/)
    const cmd = commandes.get(nom.toLowerCase())
    if (!cmd) return
    const refus = verifierAcces(msg)
    if (refus) {
      if (refus === 'maintenance') await sock.sendMessage(jid, { text: '🛠️ Le bot est en maintenance. Réessaie plus tard.' })
      return
    }
    try {
      sock.sendMessage(jid, { react: { text: '🎃', key: msg.key } }).catch(() => {})
      await cmd.run({ sock, msg, jid, args, commandes, config, nom })
    } catch (e) {
      console.log('⚠️ Erreur dans .' + nom, '-', e.message)
      await sock.sendMessage(jid, { text: '⚠️ Une erreur est survenue avec cette commande.' }).catch(() => {})
    }
  })

  setTimeout(() => {
    if (!state.creds.registered && sessions.get(numero) === entree) supprimer(numero)
  }, 10 * 60 * 1000)

  if (avecCode) {
    state.creds.registered = false

    // Attendre le premier QR (signal fiable que WhatsApp est prêt pour le pairing)
    await new Promise((resolve) => {
      let fini = false
      const done = () => { if (!fini) { fini = true; resolve() } }
      const timer = setTimeout(done, 15000)
      sock.ev.on('connection.update', (u) => {
        if (u.qr) {
          clearTimeout(timer)
          setTimeout(done, 1000)
        }
      })
    })

    await new Promise((r) => setTimeout(r, 1500))

    try {
      const code = await sock.requestPairingCode(numero, 'MELIODAS')
      console.log('🔑 Code appairage MELIODAS généré:', code)
      return code
    } catch (e) {
      console.log('⚠️ Code MELIODAS refusé:', e?.message, '-> essai code standard')
      const code = await sock.requestPairingCode(numero)
      console.log('🔑 Code appairage standard généré:', code)
      return code
    }
  }
}

function chiffresSeuls(num) {
  return String(num).replace(/\D/g, "")
}
async function effacerSession(numero) {
  const e = sessions.get(numero)
  sessions.delete(numero)
  try { e?.sock?.end?.(undefined) } catch {}
  fs.rmSync(path.join(DOSSIER, numero), { recursive: true, force: true })
  try {
    if (mongoActif()) {
      await supprimerPrefixe(`auth|${numero}|`)
      await supprimerDoc(`affect|${numero}`)
    }
  } catch (err) {
    console.log('⚠️ Nettoyage de session -', err.message)
  }
  return true
}

export async function demarrerAvecCode(numero) {
  numero = String(numero).replace(/\D/g, '');
  const vivante = sessions.get(numero);
  if (vivante?.connecte === true) throw new Error('DEJA_LIE');
  let enregistre = false;
  if (mongoActif()) enregistre = (await lireDoc(`auth|${numero}|creds`))?.registered === true;
  if (vivante || enregistre) chiffresSeuls(numero);
  const connectes = [...sessions.values()].filter((s) => s.connecte === true).length;
  if (connectes >= Number(process.env.MAX_COMPTES || 4)) throw new Error('SATURE');
  const enAttente = [...sessions.values()].filter((s) => !s.state.creds.registered).length;
  if (enAttente >= MAX_EN_ATTENTE) throw new Error('SATURE');
  const code = await demarrer(numero, true);
  if (mongoActif()) await ecrireDoc(`affect|${numero}`, MON_ID);
  return code;
}

export const estConnecte = (numero) => sessions.get(numero)?.connecte === true

async function estMien(numero) {
  if (!mongoActif()) return true
  const a = await lireDoc(`affect|${numero}`)
  return a ? String(a) === MON_ID : MON_ID === '1'
}

export async function restaurerSessions() {
  let numeros
  if (mongoActif()) {
    numeros = await listerCreds()
  } else {
    fs.mkdirSync(DOSSIER, { recursive: true })
    numeros = fs.readdirSync(DOSSIER)
  }
  for (const n of numeros) {
    if (!/^\d{8,15}$/.test(n) || !(await estLiee(n)) || !(await estMien(n))) continue
    try {
      await demarrer(n)
    } catch (e) {
      console.log('⚠️ Restauration impossible :', n, '-', e.message)
    }
    await new Promise((r) => setTimeout(r, 1500))
  }
}

export const nombreConnectes = () => [...sessions.values()].filter((s) => s.connecte).length
