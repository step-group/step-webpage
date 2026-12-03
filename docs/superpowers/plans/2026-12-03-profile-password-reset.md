# Perfil and Admin Password Reset Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Admins can reset a user's password (temporary password, forced change), and "Perfil" is a visible menu entry for every role.

**Architecture:** A `must_change_password` flag on users. `requireAuth` enforces it on every route except `/auth/me` and `/auth/profile`. A new admin route issues temporary passwords. The existing profile page clears the flag when the user sets a new password.

**Tech Stack:** Express 4, `pg`, `bcryptjs`, Node `crypto`, Jest + Supertest; React 18, React Router 6 (all already in the repo).

**Spec:** `docs/superpowers/specs/2026-12-03-profile-password-reset-design.md`

## Global Constraints

- Temporary password: 12 characters from `crypto.randomInt`, alphabet without look-alike characters (no `0 O 1 l I`); only its bcrypt hash (cost 12, like profile changes) is stored; it is returned once and never logged.
- The only routes open to a user with `must_change_password` set are `GET /api/auth/me` and `PATCH /api/auth/profile`; everything else returns 403 with `code: 'PASSWORD_CHANGE_REQUIRED'`.
- Reset is admin-only (database role), 404 for an unknown user, 400 when an admin targets themselves.
- A new password must be at least 8 characters (existing rule) and different from the current one.
- No picture, no email, no new registration flow; members, admins and externos otherwise behave exactly as before and the existing suites stay green.
- UI text and API errors are in Spanish. Add the next migration as `016_...sql`.

## Review Focus

- The enforcement covers routes mounted at bare `/api` (datasets) and `/api/equipment`, not only `/api/resources`.
- A session created before the reset is held after it (old token gets 403 until the password is changed).
- A user whose flag is set can still change their password, and doing so clears the flag so everything works again with the same token.
- A member or externo cannot call the reset route; an admin cannot reset themselves; an unknown id is 404 not 500.
- The temporary password differs on every reset and the old password stops working immediately.

---

### Task 1: Flag, reset route and enforcement

**Files:**
- Create: `api/migrations/016_must_change_password.sql`, `api/tests/password-reset.test.js`
- Modify: `api/src/middleware/auth.js`, `api/src/routes/admin.js`, `api/src/routes/auth.js`

**Interfaces:**
- Produces:
  - `POST /api/admin/users/:id/reset-password` (admin) returns `{ temporary_password: string }`.
  - `user.must_change_password: boolean` in the responses of `POST /api/auth/login` (inside `user`), `GET /api/auth/me`, and `PATCH /api/auth/profile` (inside `user`).
  - 403 `{ error, code: 'PASSWORD_CHANGE_REQUIRED' }` from any route guarded by `requireAuth` while the flag is set, except the two allowed routes.

- [ ] **Step 1: Write the failing tests** in `api/tests/password-reset.test.js` (same setup style as `external.test.js`: `truncateAll`, an admin, helpers, `afterAll(() => pool.end())`). Create users with `createUser`, whose default password is `Password123`. Each test is named and asserts exactly this:
  - `admin resets a password: old password stops working, temporary works and is flagged`: reset returns 200 with a `temporary_password` of 12 characters; login with `Password123` returns 401; login with the temporary one returns 200 and `user.must_change_password === true`.
  - `each reset gives a different temporary password`.
  - `member and external cannot reset`: both get 403; unknown id returns 404; an admin resetting their own id returns 400.
  - `a flagged user is held on every route except me and profile`: with the temporary-password token, GET `/api/resources`, `/api/equipment`, `/api/experiments`, `/api/datasets/1` each return 403 with `code === 'PASSWORD_CHANGE_REQUIRED'`; GET `/api/auth/me` returns 200 with `must_change_password === true`.
  - `a session from before the reset is held too`: a token issued before the reset gets 403 with that code on `/api/resources`.
  - `changing the password clears the flag`: PATCH `/api/auth/profile` with `current_password` = the temporary password and a new 8+ character password returns 200 and `user.must_change_password === false`; afterwards the same token reaches `/api/resources` (200) and login with the new password works.
  - `a new password equal to the current one is refused`: 400.
  - `a normal user is not flagged`: `/api/auth/me` returns `must_change_password === false` and `/api/resources` is 200.

- [ ] **Step 2: Run `cd api && npx jest --runInBand --forceExit --testTimeout=8000 password-reset` and confirm the suite fails** (route and column do not exist).

- [ ] **Step 3: Write the migration** `016_must_change_password.sql`: `ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;`.

- [ ] **Step 4: Implement** — `requireAuth` in `api/src/middleware/auth.js`: select `role, must_change_password`; when the flag is set and `req.baseUrl + req.path` is not exactly `/api/auth/me` or `/api/auth/profile`, respond 403 with the code above. `routes/auth.js`: add `must_change_password` to the login SELECT and response `user`, to the `/me` SELECT, and to the profile `RETURNING`; when `new_password` is set also set `must_change_password = FALSE`, and return 400 `{ error: 'La nueva contraseña debe ser distinta de la actual' }` when it equals `current_password`. `routes/admin.js`: add `POST /users/:id/reset-password` under `requireAdmin` as specified; the temporary password comes from a helper `generateTemporaryPassword(): string` in the same file.

- [ ] **Step 5: Run the new suite and confirm it passes**, then `cd api && npm test` and confirm every suite passes.

- [ ] **Step 6: Commit**

```bash
git add api docs
git commit -m "feat(api): admin password reset with a forced change of the temporary password"
```

---

### Task 2: Perfil in the UI

**Files:**
- Modify: `app/src/api/client.js`, `app/src/layouts/AppLayout.jsx`, `app/src/App.jsx`, `app/src/pages/Profile.jsx`, `app/src/pages/AdminUsers.jsx`, `app/src/pages/Login.jsx`

**Interfaces:**
- Consumes: `user.must_change_password` from login, `/auth/me` and the profile response; `POST /api/admin/users/:id/reset-password`.
- Produces in `api.admin`: `resetPassword(id)` returning `{ temporary_password }`.

- [ ] **Step 1: `client.js`:** add `resetPassword(id)` to `api.admin`.

- [ ] **Step 2: Menu:** in `AppLayout.jsx` add `{ to: '/app/profile', label: 'Perfil', Icon: UserCircle }` to the main menu for every role, and make externos' filter keep both Equipos and Perfil. The gear icon stays.

- [ ] **Step 3: Forced change:** in `App.jsx`, `PrivateRoute` (both variants) redirects a user with `must_change_password` to `/app/profile` when they are anywhere else. In `Profile.jsx`, show an amber banner "Tu contraseña es temporal: elige una nueva para continuar" when the flag is set, hint under "Contraseña actual" that it is the temporary one, and after a successful change update the auth context with the response user and token (the existing `login(token, user)` call) so the flag clears.

- [ ] **Step 4: Admin UI:** in `AdminUsers.jsx` add a "Restablecer contraseña" button on every row except the admin's own, opening the existing `ConfirmModal` ("¿Restablecer la contraseña de X? Se generará una contraseña temporal y tendrá que cambiarla al entrar."); on confirm call `api.admin.resetPassword` and show a window with the temporary password in monospace, a **Copiar** button, and the text "Se muestra una sola vez. Envíasela por WhatsApp; deberá cambiarla al iniciar sesión."

- [ ] **Step 5: Login help:** in `Login.jsx` add a short line under the form: "¿Olvidaste tu contraseña? Pide a un administrador que la restablezca."

- [ ] **Step 6: Verify:** `cd app && npm run build` passes. With the API and app running locally (run `npm run migrate` on the dev database first), check as real accounts: an admin resets a test user, the user logs in with the temporary password and is taken to Perfil with the banner, changes the password, and then reaches the app; an externo sees Perfil in the menu. Use the headless Edge screenshot method with a temporary helper page (deleted afterwards) and remove every test account by exact email. Report plainly anything that could not be verified.

- [ ] **Step 7: Commit**

```bash
git add app
git commit -m "feat(app): Perfil menu entry, temporary password flow and admin reset button"
```
