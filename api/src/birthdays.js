const pool = require('./db');

// Birthdays are stored as 'MM-DD', without the year.
const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const FIRST_HOUR = 8; // emails go out from 8 in the morning, Chilean time
const CHECK_EVERY_MS = 10 * 60 * 1000;

function isValidBirthday(value) {
  if (typeof value !== 'string') return false;
  const match = /^(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const month = Number(match[1]);
  const day = Number(match[2]);
  return month >= 1 && month <= 12 && day >= 1 && day <= DAYS_IN_MONTH[month - 1];
}

// Date and hour in Chile. The server runs in UTC, where the day changes three or four hours earlier.
function chileanTime(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Santiago', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit',
  }).formatToParts(now);
  const get = type => parts.find(p => p.type === type).value;
  return { day: `${get('year')}-${get('month')}-${get('day')}`, hour: Number(get('hour')) };
}

const isLeapYear = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

// Birthdays celebrated on a date. Those of 29 February move to the 28th in common years.
function birthdaysOn(day) {
  const monthDay = day.slice(5);
  return monthDay === '02-28' && !isLeapYear(Number(day.slice(0, 4))) ? ['02-28', '02-29'] : [monthDay];
}

async function sendEmail({ name, id }, day) {
  const [, month, date] = day.split('-').map(Number);
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
      // Resend drops a repeated key for 24 hours, in case two servers overlap during a deploy.
      'Idempotency-Key': `birthday-${id}-${day}`,
    },
    body: JSON.stringify({
      from: process.env.BIRTHDAY_EMAIL_FROM || 'Intranet STEP <onboarding@resend.dev>',
      to: process.env.BIRTHDAY_EMAIL_TO,
      subject: `Hoy está de cumpleaños ${name.replace(/\s+/g, ' ')}`,
      text: `Hoy, ${date} de ${MONTHS[month - 1]}, está de cumpleaños ${name}.\n\nIntranet STEP`,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Resend respondió ${res.status}: ${await res.text()}`);
}

// Emails today's birthdays that have not been announced yet. Returns how many were sent.
// A failed email is not recorded, so the next check tries it again.
async function announceBirthdays(now = new Date(), send = sendEmail) {
  const { day, hour } = chileanTime(now);
  if (hour < FIRST_HOUR) return 0;

  const { rows } = await pool.query(`
    SELECT u.id, u.name FROM users u
    WHERE u.status = 'approved' AND u.birthday = ANY($1)
      AND NOT EXISTS (SELECT 1 FROM birthday_emails e WHERE e.user_id = u.id AND e.day = $2)
    ORDER BY u.name
  `, [birthdaysOn(day), day]);

  let sent = 0;
  for (const person of rows) {
    try {
      await send(person, day);
      await pool.query('INSERT INTO birthday_emails (user_id, day) VALUES ($1, $2) ON CONFLICT DO NOTHING', [person.id, day]);
      sent++;
    } catch (err) {
      console.error(`Aviso de cumpleaños no enviado (usuario ${person.id}):`, err.message);
    }
  }
  return sent;
}

// The free server sleeps when nobody uses it, so there is no fixed hour. It checks when it starts
// and while it is awake, and .github/workflows/birthday-check.yml wakes it every morning.
function startBirthdayChecks() {
  if (!process.env.RESEND_API_KEY || !process.env.BIRTHDAY_EMAIL_TO) {
    console.log('Avisos de cumpleaños desactivados: faltan RESEND_API_KEY o BIRTHDAY_EMAIL_TO');
    return;
  }
  const check = () => announceBirthdays().catch(err => console.error('Revisión de cumpleaños:', err.message));
  check();
  setInterval(check, CHECK_EVERY_MS).unref();
}

module.exports = { isValidBirthday, chileanTime, birthdaysOn, sendEmail, announceBirthdays, startBirthdayChecks };
