// CloudWise REST API client targeting the FastAPI backend.

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (typeof err.detail === 'string') {
        detail = err.detail;
      } else if (Array.isArray(err.detail)) {
        detail = err.detail.map((d) => d.msg || JSON.stringify(d)).join('; ');
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(detail);
  }
  return res.json();
}

export const api = {
  health: () => request('/health'),
  getTemplates: () => request('/api/templates'),
  getRules: () => request('/api/rules'),
  getDeploymentModels: () => request('/api/deployment-models'),
  getPricing: () => request('/api/pricing'),
  updatePricing: (payload) =>
    request('/api/pricing', { method: 'PUT', body: JSON.stringify(payload) }),
  resetPricing: () => request('/api/pricing/reset', { method: 'POST' }),
  estimate: (workload) =>
    request('/api/estimate', { method: 'POST', body: JSON.stringify(workload) }),
  listScenarios: () => request('/api/scenarios'),
  saveScenario: (workload, notes = '') =>
    request('/api/scenarios', {
      method: 'POST',
      body: JSON.stringify({ workload, notes }),
    }),
  getScenario: (id) => request(`/api/scenarios/${encodeURIComponent(id)}`),
  deleteScenario: (id) =>
    request(`/api/scenarios/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  compareScenarios: (leftId, rightId) =>
    request(
      `/api/scenarios/compare?left_id=${encodeURIComponent(leftId)}&right_id=${encodeURIComponent(rightId)}`
    ),
  parsePrompt: (description) =>
    request('/api/ai/parse-workload', {
      method: 'POST',
      body: JSON.stringify({ description }),
    }),
};
