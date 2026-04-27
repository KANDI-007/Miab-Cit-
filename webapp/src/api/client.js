const API_BASE = import.meta.env.VITE_API_URL || '';

function getToken() {
  return localStorage.getItem('macite_token');
}

/** Évite search=undefined et clés vides dans les query strings. */
function buildSearchParams(params = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    q.append(k, String(v));
  });
  return q.toString();
}

export async function api(method, path, body = null) {
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(getToken() ? { Authorization: 'Bearer ' + getToken() } : {}),
    },
  };
  if (body && method !== 'GET') opts.body = JSON.stringify(body);
  const res = await fetch(API_BASE + '/api' + path, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText || 'Erreur réseau');
  return data;
}

/** Envoi multipart (chat : photo, document, vocal) — ne pas définir Content-Type (boundary). */
export async function apiFormData(method, path, formData) {
  const opts = {
    method,
    headers: {
      ...(getToken() ? { Authorization: 'Bearer ' + getToken() } : {}),
    },
    body: formData,
  };
  const res = await fetch(API_BASE + '/api' + path, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText || 'Erreur réseau');
  return data;
}

export const auth = {
  login: (login, password) => api('POST', '/auth/login', { login, password }),
  register: (body) => api('POST', '/auth/register', body),
  googleAuth: (credential) => api('POST', '/auth/google', { credential }),
  me: () => api('GET', '/auth/me'),
  updatePresence: (presenceStatus) => api('PATCH', '/auth/me/presence', { presenceStatus }),
  updateProfile: (body) => api('PATCH', '/auth/me/profile', body),
  /** FormData avec le champ fichier `avatar` */
  uploadAvatar: (formData) => apiFormData('POST', '/auth/me/avatar', formData),
  deleteAvatar: () => api('DELETE', '/auth/me/avatar'),
  forgotPassword: (login) => api('POST', '/auth/forgot-password', { login }),
  resetPassword: (token, newPassword) => api('POST', '/auth/reset-password', { token, newPassword }),
};

export const residents = {
  list: (params) => {
    const qs = buildSearchParams(params || {});
    return api('GET', '/residents' + (qs ? '?' + qs : ''));
  },
  create: (data) => api('POST', '/residents', data),
  setActive: (id, isActive) => api('PATCH', '/residents/' + id + '/active', { isActive }),
};

export const rent = {
  me: () => api('GET', '/rent/me'),
  /** Paiement en ligne (simulation côté serveur — à brancher sur passerelle en prod) */
  pay: (body) => api('POST', '/rent/me/pay', body),
  /** multipart: periodMonth, periodYear, proof (fichier) */
  uploadProof: (formData) => apiFormData('POST', '/rent/me/proof', formData),
  list: (params) => {
    const qs = buildSearchParams(params || {});
    return api('GET', '/rent' + (qs ? '?' + qs : ''));
  },
  update: (id, data) => api('PATCH', '/rent/' + id, data),
};

export const complaints = {
  my: () => api('GET', '/complaints/me'),
  create: (data) => api('POST', '/complaints', data),
  list: (params) => {
    const qs = buildSearchParams(params || {});
    return api('GET', '/complaints' + (qs ? '?' + qs : ''));
  },
  update: (id, data) => api('PATCH', '/complaints/' + id, data),
};

export const planning = {
  mySlots: (params) => {
    const qs = buildSearchParams(params || {});
    return api('GET', '/planning/me/slots' + (qs ? '?' + qs : ''));
  },
  myExchanges: () => api('GET', '/planning/me/exchanges'),
  exchangeCandidates: (fromSlotId) =>
    api('GET', '/planning/me/exchange-candidates?' + buildSearchParams({ fromSlotId: String(fromSlotId) })),
  requestExchange: (fromSlotId, toSlotId) =>
    api('POST', '/planning/me/exchanges', { fromSlotId, toSlotId }),
  acceptExchange: (id) => api('POST', '/planning/exchanges/' + id + '/accept'),
  refuseExchange: (id) => api('POST', '/planning/exchanges/' + id + '/refuse'),
  slots: (params) => {
    const qs = buildSearchParams(params || {});
    return api('GET', '/planning/slots' + (qs ? '?' + qs : ''));
  },
  createSlot: (data) => api('POST', '/planning/slots', data),
  updateSlot: (id, data) => api('PATCH', '/planning/slots/' + id, data),
  deleteSlot: (id) => api('DELETE', '/planning/slots/' + id),
};

export const announcements = {
  list: (params) => {
    const qs = buildSearchParams(params || {});
    return api('GET', '/announcements' + (qs ? '?' + qs : ''));
  },
  create: (data) => api('POST', '/announcements', data),
  /** multipart : title, content, type, eventDate, isPinned, image */
  createWithForm: (formData) => apiFormData('POST', '/announcements', formData),
  update: (id, data) => api('PATCH', '/announcements/' + id, data),
  updateWithForm: (id, formData) => apiFormData('PATCH', '/announcements/' + id, formData),
  delete: (id) => api('DELETE', '/announcements/' + id),
};

export const chat = {
  rooms: () => api('GET', '/chat/rooms'),
  messages: (slug, params) => {
    const qs = buildSearchParams(params || {});
    return api('GET', '/chat/rooms/' + slug + '/messages' + (qs ? '?' + qs : ''));
  },
  send: (slug, body, isAnonymous) => api('POST', '/chat/rooms/' + slug + '/messages', { body, isAnonymous }),
  /** FormData : body (légende), isAnonymous, messageType (text|image|file|audio), file */
  sendWithAttachment: (slug, formData) => apiFormData('POST', '/chat/rooms/' + slug + '/messages', formData),
  report: (messageId, reason) => api('POST', '/chat/messages/' + messageId + '/report', { reason }),
};

export const study = {
  filieres: () => api('GET', '/study/filieres'),
  courses: (params) => {
    const qs = buildSearchParams(params || {});
    return api('GET', '/study/courses' + (qs ? '?' + qs : ''));
  },
  resources: (courseId) => api('GET', '/study/courses/' + courseId + '/resources'),
  recent: () => api('GET', '/study/recent'),
  kandiAsk: (question, context) => api('POST', '/study/kandi/ask', { question, context }),
  adminCourses: (params) => {
    const qs = buildSearchParams(params || {});
    return api('GET', '/study/admin/courses' + (qs ? '?' + qs : ''));
  },
  adminCreateCourse: (body) => api('POST', '/study/admin/courses', body),
  adminUpdateCourse: (id, body) => api('PATCH', '/study/admin/courses/' + id, body),
  adminDeleteCourse: (id) => api('DELETE', '/study/admin/courses/' + id),
  adminAddResource: (courseId, body) => api('POST', '/study/admin/courses/' + courseId + '/resources', body),
  adminUploadResource: (courseId, formData) =>
    apiFormData('POST', '/study/admin/courses/' + courseId + '/resources/upload', formData),
  adminDeleteResource: (id) => api('DELETE', '/study/admin/resources/' + id),
};

export const games = {
  leaderboard: (params) => {
    const qs = buildSearchParams(params || {});
    return api('GET', '/games/leaderboard' + (qs ? '?' + qs : ''));
  },
  submitScore: (gameType, score, metadata) => api('POST', '/games/scores', { gameType, score, metadata }),
  myBadges: () => api('GET', '/games/badges/me'),
  challenges: () => api('GET', '/games/challenges'),
  myProgress: () => api('GET', '/games/me/progress'),
};

export const dashboard = {
  stats: () => api('GET', '/dashboard/stats'),
  activities: () => api('GET', '/dashboard/activities'),
};

export const notifications = {
  list: (params) => {
    const qs = buildSearchParams(params || {});
    return api('GET', '/notifications' + (qs ? '?' + qs : ''));
  },
  markRead: (id) => api('PATCH', '/notifications/' + id + '/read'),
  markAllRead: () => api('PATCH', '/notifications/read-all'),
};
