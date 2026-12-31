import { useState } from 'react';
import { MONTHS, daysInMonth } from '../utils/birthday';
import styles from './BirthdayInput.module.css';

const pad = n => String(n).padStart(2, '0');

// Day and month pickers. Calls onChange with 'MM-DD', with null when both are empty, and with
// undefined while only one of the two is chosen.
export default function BirthdayInput({ value, onChange }) {
  const [parts, setParts] = useState(() => {
    const [month = '', day = ''] = value ? value.split('-') : [];
    return { month, day };
  });

  function update(change) {
    const next = { ...parts, ...change };
    if (Number(next.day) > daysInMonth(next.month)) next.day = '';
    setParts(next);
    if (next.month && next.day) onChange(`${next.month}-${next.day}`);
    else onChange(next.month || next.day ? undefined : null);
  }

  return (
    <div className={styles.row}>
      <select className={styles.select} aria-label="Día de cumpleaños" value={parts.day} onChange={e => update({ day: e.target.value })}>
        <option value="">Día</option>
        {Array.from({ length: daysInMonth(parts.month) }, (_, i) => (
          <option key={i} value={pad(i + 1)}>{i + 1}</option>
        ))}
      </select>
      <select className={styles.select} aria-label="Mes de cumpleaños" value={parts.month} onChange={e => update({ month: e.target.value })}>
        <option value="">Mes</option>
        {MONTHS.map((name, i) => <option key={name} value={pad(i + 1)}>{name}</option>)}
      </select>
    </div>
  );
}
