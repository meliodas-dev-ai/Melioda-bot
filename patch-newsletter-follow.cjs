const fs = require('fs')
const fichiers = [
  'node_modules/@whiskeysockets/baileys/lib/Types/Mex.js',
  'node_modules/@whiskeysockets/baileys/lib/Types/Newsletter.js',
  'node_modules/@whiskeysockets/baileys/lib/Socket/newsletter.js'
]
for (const f of fichiers) {
  if (!fs.existsSync(f)) continue
  let s = fs.readFileSync(f, 'utf8')
  s = s.replace(/7871414976211147/g, '24404358912487870')
  s = s.replace(/xwa2_newsletter_follow/g, 'xwa2_newsletter_join_v2')
  fs.writeFileSync(f, s)
}
console.log('✅ patch newsletter follow appliqué')
