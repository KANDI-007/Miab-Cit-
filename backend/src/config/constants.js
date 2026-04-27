// Rôles utilisateur
export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  CONCIERGE: 'concierge',
  RESIDENT: 'resident',
};

// Statuts
export const PRESENCE_STATUS = { PRESENT: 'present', ABSENT: 'absent' };
export const ROOM_STATUS = { OCCUPIED: 'occupied', FREE: 'free', MAINTENANCE: 'maintenance' };
export const RENT_STATUS = { PAID: 'paid', UNPAID: 'unpaid', PARTIAL: 'partial' };
export const COMPLAINT_STATUS = { SUBMITTED: 'submitted', IN_PROGRESS: 'in_progress', RESOLVED: 'resolved' };

// Catégories de plaintes
export const COMPLAINT_CATEGORIES = ['sanitaire', 'electricite', 'bruit', 'proprete', 'autre'];

// Filières
export const FILIERES = ['DGI', 'ISEG', 'ISSJ'];
