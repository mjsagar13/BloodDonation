const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detailMsg = Array.isArray(data.details)
      ? data.details.map((d) => `${d.field}: ${d.message}`).join('; ')
      : '';
    throw new Error(detailMsg || data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getCamps: () => request('/camps'),
  createCamp: (payload) =>
    request('/camps', { method: 'POST', body: JSON.stringify(payload) }),
  getCampDetails: (campId) => request(`/camps/${campId}`),
  createSlot: (campId, payload) =>
    request(`/camps/${campId}/slots`, { method: 'POST', body: JSON.stringify(payload) }),
  getRegistrations: (campId, params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined)
    ).toString();
    return request(`/camps/${campId}/registrations${qs ? `?${qs}` : ''}`);
  },
  registerDonor: (campId, payload) =>
    request(`/camps/${campId}/registrations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateRegistrationStatus: (id, status) =>
    request(`/registrations/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  promoteWaitlisted: (id, force = false) =>
    request(`/registrations/${id}/promote`, {
      method: 'POST',
      body: JSON.stringify({ force }),
    }),
};
