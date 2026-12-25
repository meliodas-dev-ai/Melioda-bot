import fs from 'fs'

const file = 'node_modules/@whiskeysockets/baileys/lib/Socket/mex.js'
if (fs.existsSync(file)) {
  let s = fs.readFileSync(file, 'utf8')
  const target = `const data = JSON.parse(child.content.toString());`
  if (s.includes(target) && !s.includes('rawContent')) {
    s = s.replace(
      target,
      `const rawContent = child.content.toString();
        let data;
        try {
            data = JSON.parse(rawContent);
        } catch {
            const match = rawContent.match(/(120363\\d{10,})/);
            if (match) {
                data = { data: { [dataPath]: { id: match[1] + '@newsletter' } } };
            } else {
                data = { data: { [dataPath]: {} } };
            }
        }`
    )
    fs.writeFileSync(file, s)
    console.log('✅ mex.js patché pour les newsletters')
  } else {
    console.log('ℹ️ mex.js déjà patché ou motif introuvable')
  }
}
