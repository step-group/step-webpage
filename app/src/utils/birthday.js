// Birthdays travel as 'MM-DD', without the year.
export const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const daysInMonth = month => (month ? DAYS_IN_MONTH[Number(month) - 1] : 31);

export function formatBirthday(birthday) {
  if (!birthday) return '';
  const [month, day] = birthday.split('-').map(Number);
  return `${day} de ${MONTHS[month - 1]}`;
}
