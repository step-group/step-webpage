const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db');
const { createUser, getToken, truncateAll } = require('./helpers');

let admin, adminToken;
const DEFAULT_PASSWORD = 'Password123'; // what createUser() gives every test user

const as = (token) => ({ Authorization: `Bearer ${token}` });
const reset = (id, token) =>
  request(app).post(`/api/admin/users/${id}/reset-password`).set(as(token)).send({});
const login = (email, password) =>
  request(app).post('/api/auth/login').send({ email, password });

beforeAll(async () => {
  await truncateAll();
  admin = await createUser({ email: 'pradmin@test.com', name: 'Admin', role: 'admin' });
  adminToken = getToken(admin);
});

afterAll(() => pool.end());

describe('Admin password reset', () => {
  it('admin resets a password: the old one stops working, the temporary one works and is flagged', async () => {
    const user = await createUser({ email: 'pr1@test.com', name: 'Olvidadiza' });
    const res = await reset(user.id, adminToken);
    expect(res.status).toBe(200);
    expect(res.body.temporary_password).toHaveLength(12);

    expect((await login(user.email, DEFAULT_PASSWORD)).status).toBe(401);
    const ok = await login(user.email, res.body.temporary_password);
    expect(ok.status).toBe(200);
    expect(ok.body.user.must_change_password).toBe(true);
  });

  it('each reset gives a different temporary password', async () => {
    const user = await createUser({ email: 'pr2@test.com', name: 'Dos veces' });
    const a = await reset(user.id, adminToken);
    const b = await reset(user.id, adminToken);
    expect(a.body.temporary_password).not.toBe(b.body.temporary_password);
  });

  it('member and external cannot reset; unknown id is 404; an admin cannot reset themselves', async () => {
    const target = await createUser({ email: 'pr3@test.com', name: 'Objetivo' });
    const member = await createUser({ email: 'pr3m@test.com', name: 'Miembro' });
    const external = await createUser({ email: 'pr3e@test.com', name: 'Externa', role: 'external' });
    expect((await reset(target.id, getToken(member))).status).toBe(403);
    expect((await reset(target.id, getToken(external))).status).toBe(403);
    expect((await reset(999999, adminToken)).status).toBe(404);
    expect((await reset(admin.id, adminToken)).status).toBe(400);
  });

  it('a flagged user is held on every route except me and profile', async () => {
    const user = await createUser({ email: 'pr4@test.com', name: 'Retenida' });
    const { body } = await reset(user.id, adminToken);
    const { body: session } = await login(user.email, body.temporary_password);
    for (const path of ['/api/resources', '/api/equipment', '/api/experiments', '/api/datasets/1']) {
      const res = await request(app).get(path).set(as(session.token));
      expect([path, res.status, res.body.code]).toEqual([path, 403, 'PASSWORD_CHANGE_REQUIRED']);
    }
    const me = await request(app).get('/api/auth/me').set(as(session.token));
    expect(me.status).toBe(200);
    expect(me.body.must_change_password).toBe(true);
  });

  it('a session from before the reset is held too', async () => {
    const user = await createUser({ email: 'pr5@test.com', name: 'Sesion vieja' });
    const oldToken = getToken(user);
    expect((await request(app).get('/api/resources').set(as(oldToken))).status).toBe(200);
    await reset(user.id, adminToken);
    const after = await request(app).get('/api/resources').set(as(oldToken));
    expect([after.status, after.body.code]).toEqual([403, 'PASSWORD_CHANGE_REQUIRED']);
  });

  it('changing the password clears the flag', async () => {
    const user = await createUser({ email: 'pr6@test.com', name: 'Cambia' });
    const { body } = await reset(user.id, adminToken);
    const { body: session } = await login(user.email, body.temporary_password);

    const change = await request(app).patch('/api/auth/profile').set(as(session.token))
      .send({ current_password: body.temporary_password, new_password: 'NuevaClave456' });
    expect(change.status).toBe(200);
    expect(change.body.user.must_change_password).toBe(false);

    expect((await request(app).get('/api/resources').set(as(session.token))).status).toBe(200);
    expect((await login(user.email, 'NuevaClave456')).status).toBe(200);
  });

  it('a new password equal to the current one is refused', async () => {
    const user = await createUser({ email: 'pr7@test.com', name: 'Igual' });
    const { body } = await reset(user.id, adminToken);
    const { body: session } = await login(user.email, body.temporary_password);
    const res = await request(app).patch('/api/auth/profile').set(as(session.token))
      .send({ current_password: body.temporary_password, new_password: body.temporary_password });
    expect(res.status).toBe(400);
  });

  it('a normal user is not flagged', async () => {
    const user = await createUser({ email: 'pr8@test.com', name: 'Normal' });
    const me = await request(app).get('/api/auth/me').set(as(getToken(user)));
    expect(me.body.must_change_password).toBe(false);
    expect((await request(app).get('/api/resources').set(as(getToken(user)))).status).toBe(200);
  });
});
