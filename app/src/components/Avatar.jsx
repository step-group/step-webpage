import styles from './Avatar.module.css';

function initials(name) {
  const parts = (name || '?').trim().split(/\s+/);
  const letters = parts.length >= 2
    ? parts[0][0] + parts[parts.length - 1][0]
    : parts[0].slice(0, 2);
  return letters.toUpperCase();
}

// Round profile picture; shows the person's initials when there is no picture.
export default function Avatar({ name, src, size = 30 }) {
  const box = { width: size, height: size };
  return src
    ? <img src={src} alt="" className={styles.avatar} style={box} />
    : <span className={styles.avatar} style={{ ...box, fontSize: size * 0.37 }} aria-hidden="true">{initials(name)}</span>;
}
