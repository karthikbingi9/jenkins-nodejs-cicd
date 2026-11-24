const byId = id => document.getElementById(id);
async function request(url, options) {
  const response = await fetch(url, { cache: 'no-store', ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}
async function refresh() {
  const status = byId('status');
  status.textContent = 'Checking...';
  status.dataset.state = '';
  try {
    const [health, info, clock] = await Promise.all([request('/health'), request('/api/info'), request('/api/time')]);
    status.textContent = health.status === 'ok' ? 'Healthy' : 'Unhealthy';
    status.dataset.state = health.status === 'ok' ? 'ok' : 'error';
    byId('version').textContent = info.version;
    byId('uptime').textContent = info.uptimeSeconds + ' seconds';
    byId('time').textContent = clock.time;
    byId('message').textContent = info.message;
  } catch (error) {
    status.textContent = 'Unavailable: ' + error.message;
    status.dataset.state = 'error';
    for (const id of ['version', 'uptime', 'time', 'message']) byId(id).textContent = '—';
  }
}
byId('refresh').addEventListener('click', refresh);
byId('calculator').addEventListener('submit', async event => {
  event.preventDefault();
  try {
    const data = await request('/api/calculate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ a: byId('a').valueAsNumber, b: byId('b').valueAsNumber, operation: byId('operation').value })
    });
    byId('result').textContent = 'Result: ' + data.result;
  } catch (error) { byId('result').textContent = 'Error: ' + error.message; }
});
refresh();
