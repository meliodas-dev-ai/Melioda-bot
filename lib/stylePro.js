// Première lettre de chaque mot en gras, le reste en petites capitales.
// Le « s » reste normal, comme dans 𝐌ᴇʟɪᴏᴅᴀs.
const PETITES = {
  a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ', f:'ꜰ', g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ',
  k:'ᴋ', l:'ʟ', m:'ᴍ', n:'ɴ', o:'ᴏ', p:'ᴘ', q:'ǫ', r:'ʀ', t:'ᴛ',
  u:'ᴜ', v:'ᴠ', w:'ᴡ', y:'ʏ', z:'ᴢ',
}

export function stylePro(texte) {
  return String(texte).replace(/[A-Za-zÀ-ÿ]+/g, (mot) => {
    const premiere = mot[0]
    const reste = [...mot.slice(1).toLowerCase()].map((c) => PETITES[c] ?? c).join('')
    const debut = premiere >= 'A' && premiere <= 'Z'
      ? String.fromCodePoint(0x1d400 + premiere.charCodeAt(0) - 65)
      : (PETITES[premiere.toLowerCase()] ?? premiere)
    return debut + reste
  })
}
