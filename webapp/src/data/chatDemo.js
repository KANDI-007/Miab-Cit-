/**
 * Données de démo pour le chat (salons + discussions simulées).
 * Utilisées lorsque l’API ne renvoie pas de salons ou de messages.
 */

function ts(day, hour, min) {
  const d = new Date();
  d.setDate(d.getDate() - day);
  d.setHours(hour, min, 0, 0);
  return d.toISOString();
}

export const DEMO_ROOMS = [
  { id: 'demo-residence', slug: 'residence', name: 'Résidence', description: 'Vie en résidence et infos générales' },
  { id: 'demo-entraide', slug: 'entraide', name: 'Entraide', description: 'Covoiturage, prêts, bons plans' },
  { id: 'demo-animations', slug: 'animations', name: 'Animations', description: 'Événements et sorties' },
];

const DEMO_MESSAGES_BY_SLUG = {
  residence: [
    { id: 'r1', body: 'Quelqu\'un a des nouvelles du passage de l\'eau chaude au bloc C ?', isOwn: false, createdAt: ts(2, 9, 15), displayName: 'Marie' },
    { id: 'r2', body: 'Oui, le technicien passe demain matin apparemment.', isOwn: false, createdAt: ts(2, 9, 42), displayName: 'Kofi' },
    { id: 'r3', body: 'Merci pour l\'info !', isOwn: false, createdAt: ts(2, 10, 5), displayName: 'Marie' },
    { id: 'r4', body: 'Rappel : réunion des résidents jeudi 18h à la salle commune.', isOwn: false, createdAt: ts(1, 14, 0), displayName: 'Admin' },
    { id: 'r5', body: 'Je serai là.', isOwn: false, createdAt: ts(1, 14, 22), displayName: 'Aïcha' },
  ],
  entraide: [
    { id: 'e1', body: 'Je cherche un covoit pour Lomé samedi matin, quelqu\'un part ?', isOwn: false, createdAt: ts(1, 8, 30), displayName: 'David' },
    { id: 'e2', body: 'Moi je pars vers 9h, j’ai 2 places.', isOwn: false, createdAt: ts(1, 8, 55), displayName: 'Fatou' },
    { id: 'e3', body: 'Parfait, je te contacte en MP merci !', isOwn: false, createdAt: ts(1, 9, 10), displayName: 'David' },
    { id: 'e4', body: 'Qui aurait un chargeur MacBook à prêter ce soir ? Le mien a lâché.', isOwn: false, createdAt: ts(0, 18, 45), displayName: 'Yao' },
    { id: 'e5', body: 'J’en ai un, tu peux passer au 312.', isOwn: false, createdAt: ts(0, 19, 2), displayName: 'Séna' },
  ],
  animations: [
    { id: 'a1', body: 'Soirée jeux vendredi 20h, on confirme ?', isOwn: false, createdAt: ts(2, 19, 0), displayName: 'Équipe anim' },
    { id: 'a2', body: 'Oui ! J’amène le Monopoly.', isOwn: false, createdAt: ts(2, 19, 18), displayName: 'Komlan' },
    { id: 'a3', body: 'Moi les cartes 👍', isOwn: false, createdAt: ts(2, 19, 25), displayName: 'Adjo' },
    { id: 'a4', body: 'Match foot résidence vs cité B dimanche 15h, inscriptions au tableau.', isOwn: false, createdAt: ts(1, 12, 0), displayName: 'Équipe anim' },
  ],
};

export function getDemoMessages(slug) {
  return (DEMO_MESSAGES_BY_SLUG[slug] || []).map((m) => ({ ...m }));
}

/**
 * Réponses simulées possibles après un message de l’utilisateur (pour rendre la discussion “vivante”).
 */
export const DEMO_REPLIES = [
  'D’accord, noté 👍',
  'Merci pour l’info !',
  'Je te recontacte ça.',
  'Ok, à plus.',
  'Super, merci !',
  'On en parle à la prochaine réunion.',
  'Trop bien !',
  'Je note.',
];

export function pickRandomReply() {
  return DEMO_REPLIES[Math.floor(Math.random() * DEMO_REPLIES.length)];
}

export const DEMO_REPLY_SENDERS = ['Marie', 'Kofi', 'Admin', 'Aïcha', 'David', 'Fatou', 'Séna', 'Komlan', 'Résident'];

export function pickRandomSender() {
  return DEMO_REPLY_SENDERS[Math.floor(Math.random() * DEMO_REPLY_SENDERS.length)];
}
