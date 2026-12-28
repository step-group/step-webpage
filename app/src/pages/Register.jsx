import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import logoWhite from '../assets/step-logo-white.webp';
import styles from './Auth.module.css';

export default function Register() {
  const [form, setForm]     = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError]   = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) return setError('Las contraseñas no coinciden');
    setLoading(true);
    try {
      await api.auth.register({ name: form.name, email: form.email, password: form.password });
      setSuccess(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.panel}>
        <img src={logoWhite} alt="STEP" className={styles.panelLogo} width="560" height="207" />
        <div className={styles.panelText}>
          <h1 className={styles.panelHeading}>Únete al laboratorio</h1>
          <p className={styles.panelSub}>Solicita acceso al sistema interno. Un administrador revisará tu solicitud antes de aprobarte.</p>
        </div>
      </div>

      <div className={styles.formPanel}>
        <div className={styles.card}>
          {success ? (
            <>
              <div className={styles.successIcon}>✓</div>
              <h2 className={styles.title}>Solicitud enviada</h2>
              <p className={styles.subtitle}>Un administrador revisará tu solicitud y te dará acceso pronto.</p>
              <p className={styles.footer}><Link to="/app/login">← Volver al login</Link></p>
            </>
          ) : (
            <>
              <h2 className={styles.title}>Solicitar acceso</h2>
              <p className={styles.subtitle}>Completa el formulario para enviar tu solicitud.</p>

              {error && <p className={styles.error}>{error}</p>}

              <form onSubmit={handleSubmit} className={styles.form}>
                <label>
                  Nombre completo
                  <input type="text" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required autoFocus />
                </label>
                <label>
                  Email institucional
                  <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
                </label>
                <label>
                  Contraseña
                  <input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required minLength={8} />
                </label>
                <label>
                  Confirmar contraseña
                  <input type="password" value={form.confirm} onChange={e => setForm(f => ({ ...f, confirm: e.target.value }))} required />
                </label>
                <button type="submit" disabled={loading} className={styles.btn}>
                  {loading ? 'Enviando...' : 'Enviar solicitud'}
                </button>
              </form>

              <p className={styles.footer}>
                ¿Ya tienes acceso? <Link to="/app/login">Iniciar sesión</Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
