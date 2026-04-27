/**
 * Comptes de démonstration pour tester l'application sans backend.
 * À utiliser uniquement en développement / démo.
 */

export const DEMO_ACCOUNTS = [
  {
    role: 'super_admin',
    login: 'admin@ucao.uut',
    password: 'Admin2026!',
    label: 'Super Administrateur',
  },
  {
    role: 'concierge',
    login: 'concierge@ucao.uut',
    password: 'Concierge2026!',
    label: 'Concierge / Admin',
  },
  {
    role: 'resident',
    login: 'RES001',
    password: 'Resident2026!',
    label: 'Résident',
  },
];

/** Utilisateur mock retourné après connexion démo (super_admin ou concierge) */
export function getDemoAdminUser(role) {
  return {
    id: 1,
    email: role === 'super_admin' ? 'admin@ucao.uut' : 'concierge@ucao.uut',
    role,
    matricule: null,
    firstName: role === 'super_admin' ? 'Super' : 'Marie',
    lastName: role === 'super_admin' ? 'Admin' : 'Concierge',
    phone: null,
    avatarUrl: null,
    chatPseudo: null,
    presenceStatus: 'present',
  };
}

/** Utilisateur mock retourné après connexion démo (resident) */
export function getDemoResidentUser() {
  return {
    id: 10,
    email: null,
    role: 'resident',
    matricule: 'RES001',
    firstName: 'Marc',
    lastName: 'Koffi',
    phone: '+228 90 12 34 56',
    avatarUrl: null,
    chatPseudo: null,
    presenceStatus: 'present',
    room: { id: 1, bloc: 'B', floor: 2, number: '204' },
    filiere: { code: 'ISEG', name: 'Sciences Économiques' },
    level: 'L3',
  };
}

export function isDemoLogin(login, password) {
  return DEMO_ACCOUNTS.some(
    (a) => a.login === login.trim() && a.password === password
  );
}

export function getDemoUser(login, password) {
  const found = DEMO_ACCOUNTS.find(
    (a) => a.login === login.trim() && a.password === password
  );
  if (!found) return null;
  if (found.role === 'resident') return getDemoResidentUser();
  return getDemoAdminUser(found.role);
}
