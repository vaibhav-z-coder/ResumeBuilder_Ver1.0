<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:0F172A,50:2563EB,100:06B6D4&height=180&section=header&text=Vaibhav%20Singh&fontSize=42&fontColor=ffffff&animation=twinkling&fontAlignY=35" width="100%"/>
</div>


</div>

# Resume Builder (AI-Resume-Builder)

## 🎯 Project Overview

A modern, AI-powered resume generation platform that lets users create ATS-optimized resumes in seconds. The app includes:

- **Phone-based registration** with real-time OTP verification via Resend.
- **Forgot-Password flow** with OTP, eye-toggle password visibility, and secure password reset.
- **Dynamic UI** built with Next.js, vanilla CSS, and glass-morphism styling.
- **Server-side authentication** using NextAuth (CredentialsProvider) with case-insensitive email matching.
- **Prisma + PostgreSQL** for data persistence.
- **Google OAuth** login support.
- **Deploy-ready** on Vercel (environment variables managed securely).

---

## 🛠️ Tech Stack

| Layer      | Technology                                   |
|------------|----------------------------------------------|
| Front-end  | Next.js (React), vanilla CSS, Lucide-react icons |
| Back-end   | Next.js API routes, NextAuth (CredentialsProvider) |
| Database   | PostgreSQL via Prisma ORM |
| Email / SMS OTP | Resend API |
| AI Integration | Gemini API (future intelligent suggestions – already wired) |
| Deployment | Vercel (static & serverless functions) |

---

## 📦 Quick Start (Local Development)

1. **Clone the repository**

   git clone https://github.com/vaibhav-z-coder/ResumeBuilder_Ver1.0.git
   cd ResumeBuilder_Ver1.0

2. **Install dependencies**

   npm install   # or `yarn` if you prefer

3. **Create a `.env.local` file** (do **not** commit it). Use the values from the original `.env` as a reference and replace any secrets with your own.

   # Database
   DATABASE_URL="postgresql://<user>:<password>@<host>:<port>/<db>?sslmode=require"

   # NextAuth
   NEXTAUTH_URL="http://localhost:3000"   # keep this for local dev
   NEXTAUTH_SECRET="<random-32-byte-base64>"
   AUTH_SECRET="<same-as-NEXTAUTH_SECRET>"

   # Gemini (optional AI features)
   GEMINI_API_KEY="<your-gemini-key>"
   GEMINI_MODEL="gemini-3-flash-preview"

   # Google OAuth
   GOOGLE_CLIENT_ID="<your-google-client-id>"
   GOOGLE_CLIENT_SECRET="<your-google-client-secret>"

   # Resend (OTP via email/SMS)
   RESEND_API_KEY="<your-resend-api-key>"

4. **Run the development server**

   npm run dev

   Open http://localhost:3000 in your browser.

5. **Database migrations** (if you change the Prisma schema)

   npx prisma migrate dev --name init   # creates the tables locally

---

## 🔐 Environment Variables (What to set on Vercel)

| Variable            | Description                                             | Example |
|---------------------|---------------------------------------------------------|---------|
| `DATABASE_URL`      | PostgreSQL connection string                             | `postgresql://user:pass@host:5432/db?sslmode=require` |
| `NEXTAUTH_URL`      | Base URL of the deployed site (required for callbacks) | `https://resume-builder.vercel.app` |
| `NEXTAUTH_SECRET`   | Random secret used by NextAuth for signing tokens        | `6us2i2FwAj...` |
| `AUTH_SECRET`       | Same value as `NEXTAUTH_SECRET` (used by custom auth)   | – |
| `GEMINI_API_KEY`    | Gemini AI API key (if you enable AI suggestions)        | – |
| `GEMINI_MODEL`      | Model name – default `gemini-3-flash-preview`           | – |
| `GOOGLE_CLIENT_ID`  | Google OAuth client ID                                   | – |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret                           | – |
| `RESEND_API_KEY`    | Resend API key for sending OTP emails/SMS               | – |

> **Do NOT commit any of the above to the repository.** Vercel stores them securely under *Project Settings → Environment Variables* (choose **Production**). When you run the app locally, keep the same keys in `.env.local`.

---

## 🚀 Deploy to Vercel

1. **Connect the repo** on the Vercel dashboard (or using the Vercel CLI).  
2. **Add the environment variables** listed above. Set them for the **Production** environment.  
3. Vercel will automatically run `npm install && npm run build` and deploy the site.  
4. Once deployed, update `NEXTAUTH_URL` in Vercel to the generated URL (e.g., `https://resume-builder.vercel.app`).  
5. Add the same URL as an **Authorized redirect URI** in Google Cloud Console and any other OAuth providers you use.

---

## 📚 API Overview (Next.js API Routes)

| Route                         | Method | Description |
|-------------------------------|--------|-------------|
| `/api/auth/send-email-otp`    | `POST` | Sends a 6-digit OTP to the supplied email/phone via Resend. |
| `/api/auth/verify-otp`        | `POST` | Verifies the OTP for registration. |
| `/api/auth/forgot-password`   | `POST` | Initiates the forgot-password flow (sends OTP). |
| `/api/auth/verify-email-otp`  | `POST` | Verifies OTP for password reset. |
| `/api/auth/reset-password`    | `POST` | Updates the user's password after OTP verification. |
| `/api/register/phone`         | `POST` | Handles full registration (details + OTP verification). |

All routes expect JSON bodies and respond with `{ success: boolean, message?: string, otp?: string }`.

---

## 📂 Project Structure

```
├─ app/                     # Next.js app directory
│   ├─ login/               # Login page & modal components
│   ├─ register/            # Registration page (phone OTP flow)
│   ├─ analyzer/            # Resume-analysis UI (future feature)
│   └─ api/                 # Serverless API routes
│       └─ auth/            # Auth-related endpoints
├─ src/                     # Shared utilities & auth helpers
├─ prisma/                  # Prisma schema & migrations
│   └─ schema.prisma
├─ public/                  # Static assets (images, icons)
├─ .gitignore               # Excludes node_modules, .next, .env, etc.
├─ .env                     # **Do NOT commit** – contains secrets (already ignored)
├─ next.config.js           # Next.js configuration
├─ package.json
├─ README.md                # ← this file
└─ LICENSE                  # MIT license (optional)
```

---

## 🤝 Contributing

1. Fork the repository.  
2. Create a feature branch: `git checkout -b feature/awesome-thing`.  
3. Make your changes, ensure all tests pass (`npm test` if you have a test suite).  
4. Commit with a clear message and push to your fork.  
5. Open a Pull Request describing what you changed and why.  

Please keep the `.env` file out of the repo and update the README if you add new environment variables or API endpoints.

---

## 📄 License

This project is licensed under the **MIT License** – see the `LICENSE` file for details.

---

## 🙋‍♂️ Author

**Vaibhav Singh** – *Full-stack developer & AI enthusiast*  
GitHub: https://github.com/vaibhav-z-coder

---

*Feel free to open an issue if you encounter bugs or have feature requests!*
