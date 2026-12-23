import fs from 'fs'
let g = fs.readFileSync('lib/gestionnaire.js', 'utf8')
const ligne = "import makeWASocket, { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, makeCacheableSignalKeyStore } from '@whiskeysockets/baileys'"
if (!g.includes(ligne)) { console.log('❌ import introuvable, dis-le-moi'); process.exit(1) }
g = g.replace(ligne, `import * as baileysLib from '@whiskeysockets/baileys'
const makeWASocket = baileysLib.default ?? baileysLib.makeWASocket
const { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, makeCacheableSignalKeyStore } = baileysLib`)
fs.writeFileSync('lib/gestionnaire.js', g)
console.log('✅ import Baileys corrigé')
