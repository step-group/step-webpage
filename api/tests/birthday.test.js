const request = require('supertest');
const app = require('../src/app');
const { createUser, getToken, truncateAll } = require('./helpers');
const pool = require('../src/db');
const { chileanTime, birthdaysOn, sendEmail, announceBirthdays } = require('../src/birthdays');

let user, other, admin;
beforeAll(async () => {
  await truncateAll();
  user  = await createUser({ email: 'cumple@test.com', name: 'Cumple' });
  other = await createUser({ email: 'otro@test.com', name: 'Otro' });
  admin = await createUser({ email: 'admin@test.com', name: 'Admin', role: 'admin' });
});
afterAll(() => require('../src/db').end());

const as = (who, method, path, body) => request(app)[method](path)
  .set('Authorization', `Bearer ${getToken(who)}`).send(body);
const profile = body => as(user, 'patch', '/api/auth/profile', body);
const setFor = (who, id, birthday) => as(who, 'patch', `/api/admin/users/${id}/birthday`, { birthday });

describe('birthday in the profile', () => {
  it('is saved, returned and kept when only the name changes', async () => {
    expect((await profile({ birthday: '02-29' })).body.user.birthday).toBe('02-29');
    expect((await profile({ name: 'Cumple Nuevo' })).body.user.birthday).toBe('02-29');
    expect((await as(user, 'get', '/api/auth/me')).body.birthday).toBe('02-29');
    const login = await request(app).post('/api/auth/login').send({ email: 'cumple@test.com', password: 'Password123' });
    expect(login.body.user.birthday).toBe('02-29');
  });

  it.each(['02-30', '04-31', '13-01', '00-10', '1-1', '1990-05-04', '', 504, { a: 1 }])('refuses %p', async birthday => {
    expect((await profile({ birthday })).status).toBe(400);
  });

  it('is removed with null', async () => {
    expect((await profile({ birthday: null })).body.user.birthday).toBeNull();
  });
});

describe('admin access', () => {
  it('lets an admin set it and refuses invalid values and unknown users', async () => {
    const res = await setFor(admin, other.id, '07-15');
    expect(res.body).toMatchObject({ id: other.id, birthday: '07-15', status: 'approved' });
    expect((await setFor(admin, other.id, '07-32')).status).toBe(400);
    expect((await setFor(admin, other.id, undefined)).status).toBe(400);
    expect((await setFor(admin, 999999, '07-15')).status).toBe(404);
    const list = await as(admin, 'get', '/api/admin/users');
    expect(list.body.find(u => u.id === other.id).birthday).toBe('07-15');
  });

  it('is closed to members', async () => {
    expect((await setFor(user, other.id, '01-01')).status).toBe(403);
  });
});

describe('announcements', () => {
  const morning = new Date('2027-07-15T12:30:00Z'); // 8:30 in Chile
  const names = [];
  const send = async p => { names.push(p.name); };
  beforeEach(() => { names.length = 0; });

  it('waits for the morning, then announces approved people once', async () => {
    const gone = await createUser({ email: 'fuera@test.com', name: 'Fuera', status: 'rejected' });
    await setFor(admin, gone.id, '07-15');
    expect(await announceBirthdays(new Date('2027-07-15T11:59:00Z'), send)).toBe(0);
    expect(await announceBirthdays(morning, send)).toBe(1);
    expect(await announceBirthdays(morning, send)).toBe(0);
    expect(names).toEqual(['Otro']);
  });

  it('announces again the next year, and nobody on other days', async () => {
    expect(await announceBirthdays(new Date('2027-07-16T15:00:00Z'), send)).toBe(0);
    expect(await announceBirthdays(new Date('2028-07-15T15:00:00Z'), send)).toBe(1);
  });

  it('retries a failed email and still sends the others', async () => {
    await setFor(admin, user.id, '07-15');
    await pool.query('DELETE FROM birthday_emails');
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    const flaky = async p => { if (p.id === user.id) throw new Error('caído'); names.push(p.name); };
    expect(await announceBirthdays(morning, flaky)).toBe(1);
    expect(await announceBirthdays(morning, send)).toBe(1);
    expect(names).toEqual(['Otro', 'Cumple Nuevo']);
    log.mockRestore();
  });

  it('builds the request Resend expects and reports a refusal', async () => {
    process.env.RESEND_API_KEY = 'k'; process.env.BIRTHDAY_EMAIL_TO = 'jefe@test.com';
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValueOnce(new Response('{"id":"1"}'))
      .mockResolvedValueOnce(new Response('no', { status: 403 }));
    await sendEmail({ id: 7, name: 'Ana Pérez' }, '2027-07-15');
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    expect(options.headers['Idempotency-Key']).toBe('birthday-7-2027-07-15');
    expect(JSON.parse(options.body)).toMatchObject({ to: 'jefe@test.com', subject: 'Hoy está de cumpleaños Ana Pérez' });
    await expect(sendEmail({ id: 7, name: 'Ana' }, '2027-07-15')).rejects.toThrow('403');
    fetchMock.mockRestore();
  });
});

describe('dates', () => {
  it('uses the Chilean day and hour, not the UTC ones', () => {
    expect(chileanTime(new Date('2027-01-01T02:59:00Z'))).toEqual({ day: '2026-12-31', hour: 23 });
    expect(chileanTime(new Date('2027-01-01T03:01:00Z'))).toEqual({ day: '2027-01-01', hour: 0 });
    expect(chileanTime(new Date('2027-07-01T03:59:00Z'))).toEqual({ day: '2027-06-30', hour: 23 });
  });

  it('celebrates 29 February on the 28th in common years', () => {
    expect(birthdaysOn('2027-02-28')).toEqual(['02-28', '02-29']);
    expect(birthdaysOn('2028-02-28')).toEqual(['02-28']);
    expect(birthdaysOn('2028-02-29')).toEqual(['02-29']);
  });
});
