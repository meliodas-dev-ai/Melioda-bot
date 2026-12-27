import { lire, ecrire } from './db.js'

const TRADUCTIONS = {
  fr: {
    menu_titre: 'MENU',
    bienvenue: 'Bienvenue dans l’univers MELIODAS.',
    tape_menu: 'Tape .menu pour commencer.',
    erreur: 'Une erreur est survenue.',
    commande_inconnue: 'Commande inconnue.',
    langue_changee: 'Langue du bot changée en français.',
    aide: 'Aide',
    prefixe: 'Préfixe',
    statut: 'Statut',
    mode: 'Mode',
    prive: 'PRIVÉ',
    public: 'PUBLIC',
    connecte: 'CONNECTÉ',
    non_connecte: 'NON CONNECTÉ',
    usage: 'Usage',
    succes: 'Succès',
    echec: 'Échec',
    avertissement: 'Avertissement',
    kickall_ok: 'Expulsion de tous les membres terminée.',
    kickall_admin: 'Seul un administrateur peut utiliser .kickall.',
    kickall_groupe: 'Cette commande fonctionne uniquement dans un groupe.',
    vv_utilise: 'Réponds à une photo/vidéo à vue unique avec .vv',
    vv_introuvable: 'Média introuvable.',
    vv_avert: 'Nb : Ne pas utiliser cet outil pour nuire à qui que ce soit.',
    play_recherche: 'Recherche de',
    play_telechargement: 'Téléchargement en cours',
    play_erreur: 'Impossible de lire cette musique',
    gpt_reflexion: 'Réflexion en cours...',
    gpt_indispo: 'IA indisponible',
    gpt_usage: 'Poser une question à l’IA',
    auto_like_on: 'Auto-like des statuts activé',
    auto_like_off: 'Auto-like des statuts désactivé',
    auto_like_etat: 'Auto-like statuts actuellement',
    tts_usage: 'Usage : .tts <texte>',
    tts_erreur: 'Impossible de générer l’audio',
    langue_actuelle: 'Langue actuelle',
    langues_dispo: 'Langues disponibles : fr, en'
  },
  en: {
    menu_titre: 'MENU',
    bienvenue: 'Welcome to the MELIODAS universe.',
    tape_menu: 'Type .menu to start.',
    erreur: 'An error occurred.',
    commande_inconnue: 'Unknown command.',
    langue_changee: 'Bot language changed to English.',
    aide: 'Help',
    prefixe: 'Prefix',
    statut: 'Status',
    mode: 'Mode',
    prive: 'PRIVATE',
    public: 'PUBLIC',
    connecte: 'CONNECTED',
    non_connecte: 'NOT CONNECTED',
    usage: 'Usage',
    succes: 'Success',
    echec: 'Failure',
    avertissement: 'Warning',
    kickall_ok: 'Kick all members completed.',
    kickall_admin: 'Only an administrator can use .kickall.',
    kickall_groupe: 'This command only works in a group.',
    vv_utilise: 'Reply to a view-once photo/video with .vv',
    vv_introuvable: 'Media not found.',
    vv_avert: 'Nb: Do not use this tool to harm anyone.',
    play_recherche: 'Searching for',
    play_telechargement: 'Downloading',
    play_erreur: 'Unable to play this music',
    gpt_reflexion: 'Thinking...',
    gpt_indispo: 'AI unavailable',
    gpt_usage: 'Ask the AI a question',
    auto_like_on: 'Status auto-like enabled',
    auto_like_off: 'Status auto-like disabled',
    auto_like_etat: 'Status auto-like currently',
    tts_usage: 'Usage: .tts <text>',
    tts_erreur: 'Unable to generate audio',
    langue_actuelle: 'Current language',
    langues_dispo: 'Available languages: fr, en'
  }
}

export function langue() {
  const l = lire('langue', 'fr')
  return ['fr', 'en'].includes(l) ? l : 'fr'
}

export function changerLangue(l) {
  if (!['fr', 'en'].includes(l)) return false
  ecrire('langue', l)
  return true
}

export function t(cle) {
  const l = langue()
  return TRADUCTIONS[l]?.[cle] || TRADUCTIONS.fr[cle] || cle
}

export function traduire(cle) {
  return t(cle)
}
