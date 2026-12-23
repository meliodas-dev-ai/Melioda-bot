import fs from 'fs'
let s = fs.readFileSync('lib/gestionnaire.js', 'utf8')
if (s.includes('async function effacerSession')) { console.log('✅ déjà en place'); process.exit(0) }
const avant = s
const nouvelle = `async function effacerSession(numero) {
  const e = sessions.get(numero)
  sessions.delete(numero)
  try { e?.sock?.end?.(undefined) } catch {}
  fs.rmSync(path.join(DOSSIER, numero), { recursive: true, force: true })
  try {
    if (mongoActif()) {
      await supprimerPrefixe(\`auth|\${numero}|\`)
      await supprimerDoc(\`affect|\${numero}\`)
    }
  } catch (err) {
    console.log('⚠️ Nettoyage de session -', err.message)
  }
  return true
}

`
s = s.replace('function nettoyerNumero(num) {', 'function chiffresSeuls(num) {')
s = s.replace('if (vivante || enregistre) await nettoyerNumero(numero)', 'if (vivante || enregistre) await effacerSession(numero)')
s = s.replace('export async function demarrerAvecCode(numero) {', nouvelle + 'export async function demarrerAvecCode(numero) {')
if (s === avant) console.log('❌ rien modifié, dis-le-moi')
else { fs.writeFileSync('lib/gestionnaire.js', s); console.log('✅ nettoyage réel ajouté') }
