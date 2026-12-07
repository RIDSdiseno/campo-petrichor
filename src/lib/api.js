// Cliente de la API: cookie de sesión HttpOnly + header anti-CSRF en cada petición.
// Con VITE_DEMO=1 (versión de demostración para Netlify sin backend) responde con datos de ejemplo.
const DEMO = import.meta.env.VITE_DEMO === '1';

export async function api(path, { method = 'GET', body } = {}) {
  if (DEMO) return (await import('../demo/mock.js')).demoApi(path, { method, body });
  const res = await fetch('/api' + path, {
    method,
    credentials: 'same-origin',
    headers: { 'X-Requested-With': 'fetch', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('json') ? await res.json() : await res.text();
  if (!res.ok) {
    const e = new Error((data && data.error) || `Error ${res.status}`);
    e.status = res.status;
    e.data = data;
    throw e;
  }
  return data;
}

export async function download(path, filename) {
  if (DEMO) return (await import('../demo/mock.js')).demoDownload(path, filename);
  const res = await fetch('/api' + path, { credentials: 'same-origin', headers: { 'X-Requested-With': 'fetch' } });
  if (!res.ok) throw new Error('No se pudo descargar.');
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
