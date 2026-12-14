// The API URL is baked into the build: never localhost in production.
const API_URL = import.meta.env.VITE_API_URL;

export async function request(path, { token, body, method = body ? 'POST' : 'GET' } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  // 204 No Content: nothing to read.
  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) {
    const error = new Error(data.error || 'Erreur');
    error.status = response.status;
    throw error;
  }
  return data;
}
