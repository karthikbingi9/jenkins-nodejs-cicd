const express = require('express');
const path = require('node:path');
const pkg = require('./package.json');
const app = express();
const version = process.env.APP_VERSION || pkg.version;

app.disable('x-powered-by');
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (_req, res) => res.json({ status: 'ok', version }));
app.get('/api/info', (_req, res) => res.json({
  name: pkg.name,
  version,
  uptimeSeconds: Math.floor(process.uptime()),
  message: process.env.APP_MESSAGE || 'Your Jenkins CI/CD lab is running.'
}));
app.get('/api/time', (_req, res) => res.json({ time: new Date().toISOString() }));
app.post('/api/calculate', (req, res) => {
  const { a, b, operation } = req.body || {};
  if (!Number.isFinite(a) || !Number.isFinite(b))
    return res.status(400).json({ error: 'a and b must be finite numbers' });
  let result;
  switch (operation) {
    case 'add': result = a + b; break;
    case 'subtract': result = a - b; break;
    case 'multiply': result = a * b; break;
    case 'divide':
      if (b === 0) return res.status(400).json({ error: 'Cannot divide by zero' });
      result = a / b; break;
    default: return res.status(400).json({ error: 'Unknown operation' });
  }
  if (!Number.isFinite(result)) return res.status(400).json({ error: 'Result out of range' });
  res.json({ result });
});
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, _req, res, _next) => {
  if (err.status >= 400 && err.status < 500)
    return res.status(err.status).json({ error: 'Invalid request body' });
  console.error(err.message);
  res.status(500).json({ error: 'Internal server error' });
});
if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  const server = app.listen(port, host, () => console.log('Listening on http://' + host + ':' + port));
  process.on('SIGTERM', () => server.close(() => process.exit(0)));
}
module.exports = app;
