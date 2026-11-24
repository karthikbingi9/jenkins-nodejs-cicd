const request = require('supertest');
const app = require('../server');
describe('Jenkins lab', () => {
  test('home page loads', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Jenkins CI/CD Lab');
  });
  test('health endpoint', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(typeof res.body.version).toBe('string');
  });
  test('application info', async () => {
    const res = await request(app).get('/api/info');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('jenkins-nodejs-cicd');
    expect(res.body.uptimeSeconds).toBeGreaterThanOrEqual(0);
  });
  test('server time', async () => {
    const res = await request(app).get('/api/time');
    expect(res.status).toBe(200);
    expect(new Date(res.body.time).toISOString()).toBe(res.body.time);
  });
  test.each([['add',16],['subtract',8],['multiply',48],['divide',3]])('calculate %s', async (operation, result) => {
    const res = await request(app).post('/api/calculate').send({ a:12, b:4, operation });
    expect(res.status).toBe(200);
    expect(res.body.result).toBe(result);
  });
  test('division by zero', async () => {
    const res = await request(app).post('/api/calculate').send({ a:12,b:0,operation:'divide' });
    expect(res.status).toBe(400);
  });
  test('invalid input', async () => {
    const res = await request(app).post('/api/calculate').send({ a:'12',b:4,operation:'add' });
    expect(res.status).toBe(400);
  });
  test('unknown operation', async () => {
    const res = await request(app).post('/api/calculate').send({ a:12,b:4,operation:'power' });
    expect(res.status).toBe(400);
  });
  test('missing route', async () => {
    expect((await request(app).get('/missing')).status).toBe(404);
  });
});
