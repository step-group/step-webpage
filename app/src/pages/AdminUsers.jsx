import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import AppLayout from '../layouts/AppLayout';
import Avatar from '../components/Avatar';
import BirthdayInput from '../components/BirthdayInput';
import ConfirmModal from '../components/ConfirmModal';
import { useAuth } from '../context/AuthContext';
import { formatBirthday } from '../utils/birthday';
import styles from './AdminUsers.module.css';

const STATUS_LABEL = { pending: 'Pendiente', approved: 'Aprobado', rejected: 'Rechazado' };
const STATUS_CLASS  = { pending: 'pending',  approved: 'approved',  rejected: 'rejected' };
const ROLE_LABEL    = { member: 'miembro', admin: 'administrador', external: 'externo (solo calendario de equipos)' };

export default function AdminUsers() {
  const [users, setUsers]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [rowError, setRowError]   = useState('');
  const [pendingRole, setPendingRole] = useState(null); // { userId, userName, newRole }
  const { user: me } = useAuth();
  const [resetTarget, setResetTarget] = useState(null); // { id, name } waiting for confirmation
  const [tempResult, setTempResult]   = useState(null); // { name, password } shown once
  const [bdayTarget, setBdayTarget]   = useState(null); // { id, name, birthday } being edited
  const [bdayError, setBdayError]     = useState('');
  const [copied, setCopied]           = useState(false);

  async function copyTemporary() {
    try {
      await navigator.clipboard.writeText(tempResult.password);
      setCopied(true);
    } catch {
      setCopied(false); // the password stays on screen to copy by hand
    }
  }

  useEffect(() => {
    api.admin.users()
      .then(setUsers)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function updateStatus(id, status) {
    setRowError('');
    try {
      const updated = await api.admin.setStatus(id, status);
      setUsers(u => u.map(x => x.id === updated.id ? updated : x));
    } catch (err) {
      setRowError(err.message);
    }
  }

  async function saveBirthday() {
    setBdayError('');
    if (bdayTarget.birthday === undefined) return setBdayError('Elige el día y el mes, o deja ambos vacíos');
    try {
      const updated = await api.admin.setBirthday(bdayTarget.id, bdayTarget.birthday);
      setUsers(u => u.map(x => x.id === updated.id ? updated : x));
      setBdayTarget(null);
    } catch (err) {
      setBdayError(err.message);
    }
  }

  async function confirmRoleChange() {
    const { userId, newRole } = pendingRole;
    setPendingRole(null);
    setRowError('');
    try {
      const updated = await api.admin.setRole(userId, newRole);
      setUsers(u => u.map(x => x.id === updated.id ? updated : x));
    } catch (err) {
      setRowError(err.message);
    }
  }

  return (
    <AppLayout>
      <div className={styles.pageHeader}>
        <h2>Gestión de usuarios</h2>
      </div>

      {loading && <p className={styles.muted}>Cargando...</p>}
      {error    && <p className={styles.error}>{error}</p>}
      {rowError && <p className={styles.error}>{rowError}</p>}

      {!loading && !error && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Email</th>
                <th>Estado</th>
                <th>Rol</th>
                <th>Cumpleaños</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td><span className={styles.person}><Avatar name={u.name} src={u.avatar} size={32} />{u.name}</span></td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`${styles.badge} ${styles[STATUS_CLASS[u.status]]}`}>
                      {STATUS_LABEL[u.status]}
                    </span>
                  </td>
                  <td>
                    <select
                      value={u.role}
                      onChange={e => setPendingRole({ userId: u.id, userName: u.name, newRole: e.target.value })}
                      className={styles.select}
                    >
                      <option value="member">Miembro</option>
                      <option value="admin">Admin</option>
                      <option value="external">Externo</option>
                    </select>
                  </td>
                  <td>
                    <button
                      className={styles.btnView}
                      aria-label={`Editar cumpleaños de ${u.name}`}
                      onClick={() => { setBdayError(''); setBdayTarget({ id: u.id, name: u.name, birthday: u.birthday }); }}
                    >
                      {formatBirthday(u.birthday) || 'Agregar'}
                    </button>
                  </td>
                  <td className={styles.actions}>
                    <Link to={`/app/admin/users/${u.id}`} className={styles.btnView}>
                      Ver actividad
                    </Link>
                    {u.id !== me?.id && (
                      <button className={styles.btnView} onClick={() => setResetTarget({ id: u.id, name: u.name })}>
                        Restablecer contraseña
                      </button>
                    )}
                    {u.status !== 'approved' && (
                      <button className={styles.btnApprove} onClick={() => updateStatus(u.id, 'approved')}>
                        Aprobar
                      </button>
                    )}
                    {u.status !== 'rejected' && (
                      <button className={styles.btnReject} onClick={() => updateStatus(u.id, 'rejected')}>
                        Rechazar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pendingRole && (
        <ConfirmModal
          message={`¿Cambiar el rol de ${pendingRole.userName} a ${ROLE_LABEL[pendingRole.newRole]}?`}
          confirmLabel="Cambiar rol"
          onConfirm={confirmRoleChange}
          onCancel={() => setPendingRole(null)}
        />
      )}
      {resetTarget && (
        <ConfirmModal
          message={`¿Restablecer la contraseña de ${resetTarget.name}? Se generará una contraseña temporal y tendrá que cambiarla al entrar.`}
          confirmLabel="Restablecer"
          danger
          onCancel={() => setResetTarget(null)}
          onConfirm={async () => {
            const result = await api.admin.resetPassword(resetTarget.id); // errors show inside the dialog
            setCopied(false);
            setTempResult({ name: resetTarget.name, password: result.temporary_password });
            setResetTarget(null);
          }}
        />
      )}

      {bdayTarget && (
        <div className={styles.tempOverlay} onClick={() => setBdayTarget(null)}>
          <div className={styles.tempBox} role="dialog" aria-label={`Cumpleaños de ${bdayTarget.name}`} onClick={e => e.stopPropagation()}>
            <h3 className={styles.tempTitle}>Cumpleaños de {bdayTarget.name}</h3>
            <BirthdayInput value={bdayTarget.birthday} onChange={birthday => setBdayTarget(t => ({ ...t, birthday }))} />
            <p className={styles.tempNote}>Para quitarlo, deja el día y el mes vacíos.</p>
            {bdayError && <p className={styles.error} role="alert">{bdayError}</p>}
            <div className={styles.tempActions}>
              <button className={styles.btnView} onClick={() => setBdayTarget(null)}>Cancelar</button>
              <button className={styles.btnApprove} onClick={saveBirthday}>Guardar</button>
            </div>
          </div>
        </div>
      )}

      {tempResult && (
        <div className={styles.tempOverlay} onClick={() => setTempResult(null)}>
          <div className={styles.tempBox} onClick={e => e.stopPropagation()}>
            <h3 className={styles.tempTitle}>Contraseña temporal de {tempResult.name}</h3>
            <code className={styles.tempCode}>{tempResult.password}</code>
            <p className={styles.tempNote}>
              Se muestra una sola vez. Envíasela por WhatsApp; deberá cambiarla al iniciar sesión.
            </p>
            <div className={styles.tempActions}>
              <button className={styles.btnView} onClick={copyTemporary}>{copied ? 'Copiada' : 'Copiar'}</button>
              <button className={styles.btnApprove} onClick={() => setTempResult(null)}>Listo</button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
