import fs from 'fs'
const f = 'lib/gestionnaire.js'
let s = fs.readFileSync(f, 'utf8')
const avant = s
s = s.replace("async ({ messages, type }) => {\n    if (type !== 'notify') return\n", "async ({ messages }) => {\n")
if (s === avant) console.log('➖ filtre absent dans ce fichier')
else { fs.writeFileSync(f, s); console.log('✅ filtre retiré') }
