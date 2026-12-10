# SecureAuth — Secure Login System

A beginner-friendly authentication project using Node.js, Express, SQLite and bcrypt. It demonstrates common security controls in a small web application.

## Features

- User registration and login
- Password hashing with bcrypt (12 salt rounds)
- Server-side input validation with Joi
- Parameterized SQLite queries
- Server-managed sessions stored in SQLite
- Session ID regeneration after authentication
- HTTP-only, SameSite strict cookies
- Helmet security headers and a restrictive Content Security Policy
- Rate limiting on registration and login
- Protected dashboard and logout
- Environment-based configuration; secrets are not committed

## Requirements

- Node.js 20 or newer
- npm

## Run locally

1. Download or clone this repository.
2. Open a terminal in the project folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Create your local environment file:

   **Windows PowerShell**
   ```powershell
   Copy-Item .env.example .env
   ```

   **macOS / Linux**
   ```bash
   cp .env.example .env
   ```

5. Open `.env` and replace `SESSION_SECRET` with a long random secret (at least 32 characters). Keep `.env` private.
6. Start the server:

   ```bash
   npm start
   ```

7. Visit `http://localhost:3000`.

The SQLite database and session database are created automatically inside `data/`.

## Test checklist

- Create an account with a valid name, email and password (10–72 characters).
- Try registering the same email again; the server should reject it.
- Sign out, then sign in with the correct credentials.
- Try an incorrect password; the server should return a generic error.
- Open `/dashboard.html` while signed out; the app should redirect to sign in.
- Sign in and then sign out; the dashboard should no longer be accessible.
- Make repeated login attempts; the rate limiter should eventually respond with HTTP 429.

## Security notes

This is an educational starter project, not a complete production identity platform.

- Deploy behind HTTPS before setting `NODE_ENV=production`; secure cookies require HTTPS.
- Use a strong, unique `SESSION_SECRET` stored in your hosting provider's secret manager.
- Run `npm audit` and review dependency updates before deployment.
- Add CSRF tokens if you extend the app with state-changing browser forms or broaden cookie settings. The current app uses JSON endpoints and `SameSite=Strict` cookies as a baseline, but this is not a substitute for a dedicated CSRF design in every deployment.
- Add email verification, password reset, account lockout policy, monitoring, backups and a tested recovery process before real-world use.
- Do not commit `.env`, database files, credentials or personal user data.
- Avoid exposing detailed errors to clients; server logs intentionally omit request bodies and passwords.

## Project structure

```text
Secure-Login-System/
├── public/
│   ├── css/style.css
│   ├── js/app.js
│   ├── index.html
│   ├── register.html
│   └── dashboard.html
├── data/                 # created automatically; ignored by Git
├── .env.example
├── .gitignore
├── package.json
├── server.js
└── README.md
```

## License

MIT
