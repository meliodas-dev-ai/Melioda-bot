const fs = require('fs')
const fichiers = [
  'node_modules/redxbailays-v1/lib/Types/Newsletter.js',
  'node_modules/redxbailays-v1/lib/Types/Mex.js',
  'node_modules/redxbailays-v1/lib/Socket/newsletter.js',
  'node_modules/redxbailays-v1/lib/Socket/mex.js'
]
for (const f of fichiers) {
  if (!fs.existsSync(f)) continue
  let s = fs.readFileSync(f, 'utf8')
  if (s.includes('xwa2_newsletter_follow')) {
    s = s.replace(/xwa2_newsletter_follow/g, 'xwa2_newsletter_join_v2')
    fs.writeFileSync(f, s)
  }
}
const mex = 'node_modules/redxbailays-v1/lib/Socket/mex.js'
if (fs.existsSync(mex)) {
  let s = fs.readFileSync(mex, 'utf8')
  if (s.includes('JSON.parse(child.content.toString())')) {
    s = s.replace('JSON.parse(child.content.toString())', `(() => { const raw = child.content.toString(); try { return JSON.parse(raw); } catch { return { data: { xwa2_newsletter_join_v2: {} } }; } })()`)
    fs.writeFileSync(mex, s)
  }
}
console.log('✅ patch newsletter appliqué')
