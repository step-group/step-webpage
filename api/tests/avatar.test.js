const request = require('supertest');
const app = require('../src/app');
const { createUser, getToken, truncateAll } = require('./helpers');

const JPEG = 'data:image/jpeg;base64,' + Buffer.from('fake jpeg bytes').toString('base64');

let user, other, admin;
beforeAll(async () => {
  await truncateAll();
  user  = await createUser({ email: 'foto@test.com', name: 'Foto' });
  other = await createUser({ email: 'otro@test.com', name: 'Otro' });
  admin = await createUser({ email: 'admin@test.com', name: 'Admin', role: 'admin' });
});
afterAll(() => require('../src/db').end());

const patch = (who, body) => request(app).patch('/api/auth/profile')
  .set('Authorization', `Bearer ${getToken(who)}`).send(body);
const me = who => request(app).get('/api/auth/me').set('Authorization', `Bearer ${getToken(who)}`);

describe('profile picture', () => {
  it('is saved for the logged-in user only, without touching the name', async () => {
    const res = await patch(user, { avatar: JPEG });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ avatar: JPEG, name: 'Foto' });
    expect((await me(user)).body.avatar).toBe(JPEG);
    expect((await me(other)).body.avatar).toBeNull();
  });

  it('comes with the login response and the admin user list', async () => {
    const login = await request(app).post('/api/auth/login').send({ email: 'foto@test.com', password: 'Password123' });
    expect(login.body.user.avatar).toBe(JPEG);
    const list = await request(app).get('/api/admin/users').set('Authorization', `Bearer ${getToken(admin)}`);
    expect(list.body.find(u => u.id === user.id).avatar).toBe(JPEG);
  });

  it('is kept when only the name changes', async () => {
    const res = await patch(user, { name: 'Foto Nueva' });
    expect(res.body.user).toMatchObject({ avatar: JPEG, name: 'Foto Nueva' });
  });

  it.each([
    ['SVG',             'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='],
    ['an external URL', 'https://example.com/foto.jpg'],
    ['a script URL',    'javascript:alert(1)'],
    ['a huge image',    'data:image/jpeg;base64,' + 'A'.repeat(80000)],
    ['a non-string',    { a: 1 }],
  ])('refuses %s', async (_, avatar) => {
    expect((await patch(user, { avatar })).status).toBe(400);
    expect((await me(user)).body.avatar).toBe(JPEG);
  });

  it('is removed with null', async () => {
    expect((await patch(user, { avatar: null })).body.user.avatar).toBeNull();
  });
});
