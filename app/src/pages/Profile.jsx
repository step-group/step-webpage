import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import AppLayout from '../layouts/AppLayout';
import Avatar from '../components/Avatar';
import BirthdayInput from '../components/BirthdayInput';
import { fileToAvatar } from '../utils/avatarImage';
import styles from './Profile.module.css';

const STATUS_LABEL = {
  running:           'En curso',
  success:           'Completado',
  failure:           'Fallido',
  need_to_be_redone: 'Repetir',
  draft:             'Borrador',
  submitted:         'Enviado',
  under_review:      'En revisión',
  published:         'Publicado',
};
const STATUS_CLASS = {
  running:           'inProgress',
  success:           'completed',
  failure:           'failure',
  need_to_be_redone: 'draft',
  draft:             'draft',
  submitted:         'inProgress',
  under_review:      'draft',
  published:         'published',
};

function fmtDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('es-CL', { year: 'numeric', month: 'short', day: 'numeric' });
}

function ActivityBlock({ title, items, empty, renderItem }) {
  return (
    <section className={styles.actSection}>
      <h3 className={styles.actSectionTitle}>
        {title}
        <span className={styles.actCount}>{items.length}</span>
      </h3>
      {items.length === 0
        ? <p className={styles.actEmpty}>{empty}</p>
        : <div className={styles.actList}>{items.map(renderItem)}</div>}
    </section>
  );
}

export default function Profile() {
  const { user, login } = useAuth();

  const [name, setName]               = useState(user?.name || '');
  const [birthday, setBirthday]       = useState(user?.birthday ?? null);
  const [nameMsg, setNameMsg]         = useState('');
  const [nameErr, setNameErr]         = useState('');
  const [savingName, setSavingName]   = useState(false);

  const fileInput = useRef(null);
  const [photoErr, setPhotoErr]       = useState('');
  const [savingPhoto, setSavingPhoto] = useState(false);

  const [pwd, setPwd] = useState({ current: '', next: '', confirm: '' });
  const [pwdMsg, setPwdMsg]   = useState('');
  const [pwdErr, setPwdErr]   = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  const [activity, setActivity] = useState(null);
  useEffect(() => {
    // External users (outside the lab) have no experiments, datasets or publications to list.
    if (user?.role === 'external') return;
    api.auth.activity().then(setActivity).catch(() => {});
  }, [user?.role]);

  async function savePhoto(getAvatar) {
    setPhotoErr('');
    setSavingPhoto(true);
    try {
      const { user: updated, token } = await api.auth.updateProfile({ avatar: await getAvatar() });
      login(token, updated);
    } catch (err) {
      setPhotoErr(err.message);
    } finally {
      setSavingPhoto(false);
    }
  }

  function onPhotoChosen(e) {
    const file = e.target.files[0];
    e.target.value = ''; // lets the same file be chosen again
    if (file) savePhoto(() => fileToAvatar(file));
  }

  async function saveName(e) {
    e.preventDefault();
    setNameErr(''); setNameMsg('');
    if (!name.trim()) return setNameErr('El nombre no puede estar vacío');
    if (birthday === undefined) return setNameErr('Elige el día y el mes de tu cumpleaños, o deja ambos vacíos');
    setSavingName(true);
    try {
      const { user: updated, token } = await api.auth.updateProfile({ name, birthday });
      login(token, updated);
      setNameMsg('Datos actualizados correctamente');
    } catch (err) {
      setNameErr(err.message);
    } finally {
      setSavingName(false);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    setPwdErr(''); setPwdMsg('');
    if (pwd.next !== pwd.confirm) return setPwdErr('Las contraseñas no coinciden');
    if (pwd.next.length < 8) return setPwdErr('Mínimo 8 caracteres');
    setSavingPwd(true);
    try {
      const { user: updated, token } = await api.auth.updateProfile({
        current_password: pwd.current,
        new_password: pwd.next,
      });
      login(token, updated);
      setPwd({ current: '', next: '', confirm: '' });
      setPwdMsg('Contraseña actualizada correctamente');
    } catch (err) {
      setPwdErr(err.message);
    } finally {
      setSavingPwd(false);
    }
  }

  return (
    <AppLayout>
      <h2 className={styles.heading}>Mi perfil</h2>

      {user?.must_change_password && (
        <p className={styles.tempBanner}>
          Tu contraseña es temporal: elige una nueva para continuar.
        </p>
      )}

      <div className={styles.columns}>
        {/* Nombre */}
        <section className={styles.card}>
          <h3 className={styles.sectionTitle}>Información personal</h3>
          <div className={styles.photoRow}>
            <Avatar name={user?.name} src={user?.avatar} size={88} />
            <div>
              <div className={styles.photoActions}>
                <button type="button" className={styles.btnSecondary} disabled={savingPhoto} onClick={() => fileInput.current.click()}>
                  {savingPhoto ? 'Guardando...' : user?.avatar ? 'Cambiar foto' : 'Subir foto'}
                </button>
                {user?.avatar && (
                  <button type="button" className={styles.btnText} disabled={savingPhoto} onClick={() => savePhoto(() => null)}>
                    Quitar
                  </button>
                )}
              </div>
              <p className={styles.photoHint}>JPG o PNG. Se recorta en forma de círculo.</p>
              {photoErr && <p className={styles.error} role="alert">{photoErr}</p>}
            </div>
            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={onPhotoChosen} hidden aria-label="Foto de perfil" />
          </div>
          <form onSubmit={saveName} className={styles.form}>
            <label className={styles.label}>
              Nombre completo
              <input
                className={styles.input}
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            </label>
            <label className={styles.label}>
              Email
              <input className={styles.input} value={user?.email || ''} disabled />
            </label>
            <div className={styles.label}>
              Cumpleaños (opcional)
              <BirthdayInput value={birthday} onChange={setBirthday} />
              <span>Ese día se avisa para que el laboratorio te salude.</span>
            </div>
            {nameErr && <p className={styles.error}>{nameErr}</p>}
            {nameMsg && <p className={styles.success}>{nameMsg}</p>}
            <button className={styles.btnPrimary} type="submit" disabled={savingName}>
              {savingName ? 'Guardando...' : 'Guardar datos'}
            </button>
          </form>
        </section>

        {/* Contraseña */}
        <section className={styles.card}>
          <h3 className={styles.sectionTitle}>Cambiar contraseña</h3>
          <form onSubmit={savePassword} className={styles.form}>
            <label className={styles.label}>
              Contraseña actual{user?.must_change_password && ' (la contraseña temporal que te dieron)'}
              <input
                className={styles.input}
                type="password"
                value={pwd.current}
                onChange={e => setPwd(p => ({ ...p, current: e.target.value }))}
                required
              />
            </label>
            <label className={styles.label}>
              Nueva contraseña
              <input
                className={styles.input}
                type="password"
                value={pwd.next}
                onChange={e => setPwd(p => ({ ...p, next: e.target.value }))}
                required
                minLength={8}
              />
            </label>
            <label className={styles.label}>
              Confirmar contraseña
              <input
                className={styles.input}
                type="password"
                value={pwd.confirm}
                onChange={e => setPwd(p => ({ ...p, confirm: e.target.value }))}
                required
              />
            </label>
            {pwdErr && <p className={styles.error}>{pwdErr}</p>}
            {pwdMsg && <p className={styles.success}>{pwdMsg}</p>}
            <button className={styles.btnPrimary} type="submit" disabled={savingPwd}>
              {savingPwd ? 'Guardando...' : 'Cambiar contraseña'}
            </button>
          </form>
        </section>
      </div>

      {/* Activity */}
      {activity && (
        <div className={styles.activity}>
          <ActivityBlock
            title="Mis experimentos"
            empty="Aún no has creado experimentos."
            items={activity.experiments}
            renderItem={e => (
              <Link key={e.id} to={`/app/experiments/${e.id}`} className={styles.actCard}>
                <div className={styles.actMain}>
                  <span className={styles.actTitle}>{e.title}</span>
                  <span className={styles.actMeta}>
                    {e.date && <>{fmtDate(e.date)} · </>}
                    {e.dataset_count} dataset{e.dataset_count !== 1 ? 's' : ''} · {e.steps_done}/{e.steps_total} pasos
                  </span>
                </div>
                <span className={`${styles.badge} ${styles[STATUS_CLASS[e.status] || 'planned']}`}>
                  {STATUS_LABEL[e.status] || e.status}
                </span>
              </Link>
            )}
          />
          <ActivityBlock
            title="Mis datasets"
            empty="Aún no has creado datasets."
            items={activity.datasets}
            renderItem={d => (
              <Link key={d.id} to={`/app/experiments/${d.experiment_id}`} className={styles.actCard}>
                <div className={styles.actMain}>
                  <span className={styles.actTitle}>{d.title}</span>
                  <span className={styles.actMeta}>
                    {d.equipment && <>{d.equipment} · </>}
                    {d.row_count} fila{d.row_count !== 1 ? 's' : ''} · <em>{d.experiment_title}</em>
                  </span>
                </div>
                <span className={styles.pointCount}>{d.row_count} pts</span>
              </Link>
            )}
          />
          <ActivityBlock
            title="Mis publicaciones"
            empty="Aún no has creado publicaciones."
            items={activity.publications}
            renderItem={p => (
              <Link key={p.id} to={`/app/publications/${p.id}`} className={styles.actCard}>
                <div className={styles.actMain}>
                  <span className={styles.actTitle}>{p.title}</span>
                  <span className={styles.actMeta}>{fmtDate(p.created_at)}</span>
                </div>
                <span className={`${styles.badge} ${styles[STATUS_CLASS[p.status] || 'draft']}`}>
                  {STATUS_LABEL[p.status] || p.status}
                </span>
              </Link>
            )}
          />
        </div>
      )}
    </AppLayout>
  );
}
