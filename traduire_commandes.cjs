const fs = require('fs')
const path = require('path')

const dossier = 'commands'
const fichiers = fs.readdirSync(dossier).filter((f) => f.endsWith('.js'))

// Dictionnaire de traduction des phrases fréquentes
const DICO = {
  'Réponds à une photo/vidéo à vue unique avec .vv': 'Reply to a view-once photo/video with .vv',
  'Média introuvable dans le cache.': 'Media not found in cache.',
  'Message cité illisible.': 'Quoted message unreadable.',
  "Ce n'est pas un média à vue unique.": 'This is not a view-once media.',
  'Impossible de récupérer le média': 'Unable to retrieve the media',
  'Cette commande fonctionne uniquement dans un groupe.': 'This command only works in a group.',
  'Seul un administrateur peut utiliser .kickall.': 'Only an administrator can use .kickall.',
  'Aucun membre à retirer.': 'No members to remove.',
  'Expulsion de': 'Removing',
  'membre(s)': 'member(s)',
  'Recherche de': 'Searching for',
  'Téléchargement en cours': 'Downloading',
  'Téléchargement de': 'Downloading',
  'Impossible de lire cette musique': 'Unable to play this music',
  'Aucun résultat trouvé': 'No result found',
  'Toutes les APIs ont échoué': 'All APIs failed',
  'Auto-like des statuts activé': 'Status auto-like enabled',
  'Auto-like des statuts désactivé': 'Status auto-like disabled',
  'Auto-like statuts actuellement': 'Status auto-like currently',
  'Usage :': 'Usage:',
  'Réflexion en cours...': 'Thinking...',
  'IA indisponible': 'AI unavailable',
  'Clé GROQ_API_KEY manquante dans Hostless': 'GROQ_API_KEY missing in Hostless',
  'Impossible de générer l’audio': 'Unable to generate audio',
  'Langue du bot changée en français.': 'Bot language changed to French.',
  'Langue du bot changée en anglais.': 'Bot language changed to English.',
  'Langue actuelle': 'Current language',
  'Langues disponibles : fr, en': 'Available languages: fr, en',
  'Réponse :': 'Reply:',
  'Erreur :': 'Error:',
  'Succès': 'Success',
  'Échec': 'Failure',
  'Avertissement': 'Warning',
  'Connecté': 'Connected',
  'Non connecté': 'Not connected',
  'Privé': 'Private',
  'Public': 'Public',
  'Bienvenue dans l’univers MELIODAS.': 'Welcome to the MELIODAS universe.',
  'Tape .menu pour commencer.': 'Type .menu to start.',
  'Une erreur est survenue.': 'An error occurred.',
  'Commande inconnue.': 'Unknown command.',
  'Aide': 'Help',
  'Préfixe': 'Prefix',
  'Statut': 'Status',
  'Mode': 'Mode'
}

let total = 0
let modifs = 0

for (const fichier of fichiers) {
  const chemin = path.join(dossier, fichier)
  let contenu = fs.readFileSync(chemin, 'utf8')
  let modifie = false

  for (const [fr, en] of Object.entries(DICO)) {
    const motif = new RegExp(fr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')
    if (motif.test(contenu)) {
      contenu = contenu.replace(motif, `\${t('__TRAD__${Buffer.from(fr).toString('base64')}__')}`)
      modifie = true
      modifs++
    }
  }

  if (modifie) {
    // Ajouter l'import de t si absent
    if (!contenu.includes("from '../lib/langue.js'")) {
      contenu = contenu.replace(
        /^(import .*\n)/m,
        `$1import { t } from '../lib/langue.js'\n`
      )
    }
    fs.writeFileSync(chemin, contenu)
    console.log('✅', fichier, 'modifié')
  }
  total++
}

// Ajouter les traductions dans langue.js
const languePath = 'lib/langue.js'
let langue = fs.readFileSync(languePath, 'utf8')

if (!langue.includes('__TRAD__')) {
  const ajouts = {}
  for (const [fr, en] of Object.entries(DICO)) {
    const cle = `__TRAD__${Buffer.from(fr).toString('base64')}__`
    ajouts[cle] = { fr, en }
  }

  const blocFr = Object.entries(ajouts).map(([cle, v]) => `  '${cle}': ${JSON.stringify(v.fr)},`).join('\n')
  const blocEn = Object.entries(ajouts).map(([cle, v]) => `  '${cle}': ${JSON.stringify(v.en)},`).join('\n')

  langue = langue.replace(
    /const TRADUCTIONS = \{/,
    `const TRADUCTIONS = {`
  )
  langue = langue.replace(
    /fr: \{/,
    `fr: {\n${blocFr}`
  )
  langue = langue.replace(
    /en: \{/,
    `en: {\n${blocEn}`
  )
  fs.writeFileSync(languePath, langue)
  console.log('✅ langue.js enrichi avec les traductions')
}

console.log(`✅ ${modifs} phrases traduites dans ${total} fichiers`)
