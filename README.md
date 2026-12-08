# Digital Library

A gamified learning web app. Students read material in four subjects (Programming, Math, Science and
Business), then prove what they learned in level-based quests that earn XP, levels, streaks and
achievements. A voice-controlled AI quiz lets them answer by speaking.

## Features

- **Subject quests**: each subject has levels that unlock one after another. Passing a level earns XP.
- **Progress tracking**: levels, XP, daily streaks and eight achievements, shown on the profile page.
- **Voice AI quiz**: a TensorFlow.js speech model running in the browser recognises the spoken answer
  ("Programming", "Math", "Science" or "Business"). Bonus XP is capped per day.
- **Guest mode**: visitors can play straight away as a temporary guest that expires after 24 hours,
  then register to keep their progress.
- **Accounts**: register, log in, change username, email, password or avatar, reset progress, delete account.
- **Responsive**: layouts for phones, tablets and desktops, with 44px touch targets on touch screens.

## Tech stack

| Layer    | Technology                                                       |
| -------- | ---------------------------------------------------------------- |
| Server   | Node.js, Express 5                                               |
| Database | MongoDB Atlas with Mongoose                                      |
| Sessions | express-session with connect-mongo                               |
| Security | helmet, express-rate-limit, bcrypt                               |
| Frontend | HTML, CSS (cascade layers), vanilla JavaScript                   |
| AI       | TensorFlow.js and the speech-commands model, with a custom model |

## Security

The app follows the OWASP Cheat Sheets, OWASP ASVS and NIST SP 800-63B.

- **Passwords**: 15 to 64 characters, checked against known data breaches with the Have I Been Pwned
  range API (only the first 5 characters of the SHA-1 hash leave the server), hashed with bcrypt at cost 12.
- **Login**: rate limited per IP and per account, with the same response time whether or not the account exists.
- **Sessions**: stored server-side in MongoDB. The session ID changes on login and password change,
  and a password change logs out every other device. Logins last 14 days without a visit, and 30 days at most.
  The cookie is `HttpOnly`, `SameSite=Lax`, `Secure` and `__Host-` prefixed in production.
- **Headers**: a strict Content Security Policy with no inline scripts or styles, HSTS,
  `X-Frame-Options: DENY`, `nosniff`, a Permissions Policy, and `Cache-Control: no-store` on personal pages.
- **Requests**: JSON bodies only, capped at 10 KB. Input is type-checked to block NoSQL injection.
  Other origins are rejected by CORS.
- **Third-party scripts**: loaded with Subresource Integrity hashes.
- **Errors and logs**: details stay on the server as structured JSON logs and never reach the browser.
- **Dependencies**: `npm audit` reports no known vulnerabilities.

## Getting started

Requirements: Node.js 20 or newer and a MongoDB database (a free MongoDB Atlas cluster works).

```bash
git clone https://github.com/AR-SWE/Digital_Library.git
cd Digital_Library
npm install
# create a .env file with the variables listed below
npm run dev
```

Open http://localhost:3500.

## Environment variables

| Name             | Required | Description                                                         |
| ---------------- | -------- | ------------------------------------------------------------------- |
| `DATABASE_URI`   | Yes      | MongoDB connection string                                           |
| `SESSION_SECRET` | Yes      | Random string of at least 32 characters, used to sign session cookies |
| `NODE_ENV`       | No       | Set to `production` when deployed                                   |
| `PORT`           | No       | Port to listen on, default `3500`                                   |

Generate a session secret with:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

## Deployment (Render)

1. In Render, create a **Web Service** from this repository.
2. Build command: `npm install`. Start command: `npm start`.
3. Under **Environment**, add `DATABASE_URI`, `SESSION_SECRET` (a new random value) and `NODE_ENV=production`.
   Render sets `PORT` itself.
4. Render serves the app over HTTPS behind one proxy, which matches the app's `trust proxy` setting.
5. In MongoDB Atlas, allow connections from Render's outbound IP addresses
   (the service's **Connect** menu lists them).

## Project structure

```
config/        database, sessions, security headers, rate limits, password and input checks
controllers/   request handlers for auth, profile, learning, quests and the AI quiz
data/          quiz and voice-quiz questions
middleware/    session check and guest account creation
models/        Mongoose user model
public/        CSS, browser JavaScript, images and the AI model files
routes/        Express routers
views/         HTML pages
server.js      app entry point
```

## License

[PolyForm Noncommercial 1.0.0](LICENSE). You may use, study and change this code for personal,
educational and other non-commercial purposes. Commercial use is not allowed without written permission.

## Third-party content

Book cover images in `public/img/*-covers/` belong to their respective publishers and authors.
They are shown only to identify each book and are not covered by this project's license.
