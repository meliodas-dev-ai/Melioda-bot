const fs = require('fs')
const path = require('path')

function patchFile(file) {
  let s = fs.readFileSync(file, 'utf8')
  const target = 'const data = JSON.parse(child.content.toString());'
  if (!s.includes(target) || s.includes('rawContentPatched')) {
    console.log('ℹ️ Déjà patché ou motif absent :', file)
    return
  }
  s = s.replace(
    target,
    `const rawContentPatched = child.content.toString();
        let data;
        try {
            data = JSON.parse(rawContentPatched);
        } catch {
            const match = rawContentPatched.match(/(120363\\d{10,})/);
            data = match ? { data: { [dataPath]: { id: match[1] + '@newsletter' } } } : { data: {} };
        }`
  )
  fs.writeFileSync(file, s)
  console.log('✅ Patch appliqué :', file)
}

const base = path.join('node_modules', 'redxbailays-v1', 'lib')
const direct = path.join(base, 'Socket', 'mex.js')
if (fs.existsSync(direct)) patchFile(direct)

function walk(dir) {
  if (!fs.existsSync(dir)) return
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f)
    if (fs.statSync(p).isDirectory()) walk(p)
    else if (f === 'mex.js') patchFile(p)
  }
}
walk(base)
