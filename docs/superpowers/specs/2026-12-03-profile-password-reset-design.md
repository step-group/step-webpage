# Perfil and admin password reset — design

Date: 2026-12-03. Status: approved in conversation (the user dropped the profile picture and chose "option 1", admin reset). Size: small feature, so this is the short design. Builds on the existing "Mi perfil" page.

## Intent and why

A labmate forgot her password and could not log in one morning, and nothing in the platform could help her. An admin must be able to restore access without any email service (the lab coordinates over WhatsApp). The existing profile page (name and password change) stays, and gets a visible "Perfil" entry in the menu for every role, externos included.

## Goals

- An admin can reset any other user's password from **Usuarios**. The system shows a one-time temporary password for the admin to pass on by WhatsApp.
- A user with a temporary password must choose a new password before doing anything else, in the UI **and** on the server.
- "Perfil" appears in the sidebar menu for admins, members and externos.
- The login page tells people what to do if they forgot their password.

## Non-goals and anti-goals

- No profile picture (dropped by the user). No email, no self-service "forgot password" link.
- No server command for a locked-out only admin (not requested; offered, unanswered).
- The temporary password is never stored or logged in plain text and is shown once only.
- Do not change how members, admins or externos otherwise log in or use the app.

## Decisions

- Migration `016`: `users.must_change_password BOOLEAN NOT NULL DEFAULT FALSE` (existing users unaffected).
- `POST /api/admin/users/:id/reset-password` (admin only): generates a 12-character temporary password with `crypto.randomInt` from an alphabet without look-alike characters, stores only its bcrypt hash, sets `must_change_password = TRUE`, returns `{ temporary_password }`. 404 for an unknown user; 400 if an admin targets their own account (they use Perfil).
- Server enforcement lives in `requireAuth`, which already loads the user's current role: if `must_change_password` is set, every route except `GET /api/auth/me` and `PATCH /api/auth/profile` answers 403 `{ error, code: 'PASSWORD_CHANGE_REQUIRED' }`. Because the flag is read from the database, sessions that existed before the reset are held too.
- `PATCH /api/auth/profile` clears the flag when a new password is set, and now refuses a new password equal to the current one. `login`, `/auth/me` and the profile response include `must_change_password`.
- Frontend: a user with the flag is redirected to `/app/profile` from every other page, sees a banner explaining the temporary password, and the "current password" field hints that it is the temporary one.
- Admin UI: a "Restablecer contraseña" button per user (not on the admin's own row) with a confirmation, then a window showing the temporary password with a copy button and the note "se muestra una sola vez".
- Known and accepted: the admin knows the temporary password until the user changes it; a reset does not log out sessions, it holds them (see above); login has no brute-force limiting (existing).

## Approaches considered

1. Flag column plus enforcement in `requireAuth` (chosen): one place, closes every route, no new tables.
2. Short-lived reset tokens or codes: more moving parts and needs a place to send them.
3. UI-only forcing: trivially bypassed by calling the API directly.

## Design

**Database:** `api/migrations/016_must_change_password.sql`.
**API:** `api/src/routes/admin.js` (reset route), `api/src/routes/auth.js` (login, me, profile), `api/src/middleware/auth.js` (enforcement).
**Frontend:** `app/src/layouts/AppLayout.jsx` (Perfil menu entry, externos' filter), `app/src/App.jsx` (forced-change guard), `app/src/pages/Profile.jsx` (banner and hint), `app/src/pages/AdminUsers.jsx` (reset button and dialog), `app/src/api/client.js`, `app/src/pages/Login.jsx` (help text).
**Tests:** new `api/tests/password-reset.test.js`.

## Left to the builder

Exact wording and styling of the dialog and banner, and the temporary-password alphabet details.
