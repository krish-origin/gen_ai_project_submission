const API_BASE = '';

async function handleResponse(res) {
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(text || `Server returned non-JSON response (${res.status})`);
  }
  if (!res.ok) {
    const detail = data?.detail;
    const msg = Array.isArray(detail)
      ? detail.map((d) => `${d.loc?.slice(-1)[0] || 'field'}: ${d.msg}`).join('; ')
      : detail || `Request failed with status ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/api/health`);
  return handleResponse(res);
}

export async function fetchConfig() {
  const res = await fetch(`${API_BASE}/api/config`);
  return handleResponse(res);
}

export async function analyzeSafety(formData) {
  const res = await fetch(`${API_BASE}/api/safety/analyze`, {
    method: 'POST',
    body: formData,
  });
  return handleResponse(res);
}

export async function analyzeCracks(formData) {
  const res = await fetch(`${API_BASE}/api/cracks/analyze`, {
    method: 'POST',
    body: formData,
  });
  return handleResponse(res);
}

export async function generatePlan(payload, provider) {
  const qs = provider ? `?provider=${encodeURIComponent(provider)}` : '';
  const res = await fetch(`${API_BASE}/api/planning/generate${qs}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function estimateValuation(formData) {
  const res = await fetch(`${API_BASE}/api/valuation/estimate`, {
    method: 'POST',
    body: formData,
  });
  return handleResponse(res);
}

export async function fetchDailyAdvisory(payload, provider) {
  const qs = provider ? `?provider=${encodeURIComponent(provider)}` : '';
  const res = await fetch(`${API_BASE}/api/assistant/daily-advisory${qs}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function askKnowledge(formData) {
  const res = await fetch(`${API_BASE}/api/assistant/knowledge`, {
    method: 'POST',
    body: formData,
  });
  return handleResponse(res);
}

export async function fetchHistory(moduleFilter = '') {
  const qs = moduleFilter ? `?module=${encodeURIComponent(moduleFilter)}` : '';
  const res = await fetch(`${API_BASE}/api/history${qs}`);
  return handleResponse(res);
}

export async function deleteHistoryRecord(recordId) {
  const res = await fetch(`${API_BASE}/api/history/${encodeURIComponent(recordId)}`, {
    method: 'DELETE',
  });
  return handleResponse(res);
}
