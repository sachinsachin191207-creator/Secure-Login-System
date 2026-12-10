# Secure Login System

A secure authentication demo built with Node.js, Express and SQLite.

## Features
- User registration and login
- bcrypt password hashing
- Joi input validation
- Parameterized SQLite queries
- Server-side sessions
- Helmet security headers
- Login and registration rate limiting
- Protected dashboard and logout

## Run locally
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set a long random `SESSION_SECRET`.
4. Run `npm start`.
5. Open `http://localhost:3000`.

This is an educational starter project, not a production-ready identity service.
