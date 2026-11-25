export async function getJSON(url, options = {}) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(10000),
    ...options
  });
  if (!response.ok)
    throw new Error('The service returned HTTP ' + response.status + '.');
  return {
    status: response.status,
    data: response.status === 204 ? null : await response.json()
  };
}
export function practiceRequest(method, id, title) {
  const base = 'https://jsonplaceholder.typicode.com/posts';
  const endpoint =
    method === 'POST' ? base : base + '/' + encodeURIComponent(id);
  const withBody = ['POST', 'PUT', 'PATCH'].includes(method);
  return getJSON(endpoint, {
    method,
    ...(withBody
      ? {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            method === 'PATCH'
              ? { title }
              : { title, body: 'StockFlow API exercise', userId: 1 }
          )
        }
      : {})
  });
}
