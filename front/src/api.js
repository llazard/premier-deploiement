// The API URL is baked into the build: never localhost in production.
const API_URL = import.meta.env.VITE_API_URL;

export async function request(path, { token, body } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error || 'Erreur');
    error.status = response.status;
    throw error;
  }
  return data;
}
