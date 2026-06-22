# 🎯 Interview Agent — AI-Powered Interview Assistant

Real-time AI interview assistant. Listens to questions, generates tailored answers based on your resume and the job description.

---

## 🚀 Deploy to Vercel in 5 minutes

### Step 1 — Get an Anthropic API Key
1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Sign up / log in
3. Click **API Keys** → **Create Key**
4. Copy the key (starts with `sk-ant-...`)

### Step 2 — Put the project on GitHub
1. Create a new repo at [github.com/new](https://github.com/new)
2. Upload this entire folder (drag & drop all files)
3. Click **Commit changes**

### Step 3 — Deploy on Vercel
1. Go to [vercel.com](https://vercel.com) and sign up (free)
2. Click **Add New Project**
3. Import your GitHub repo
4. Under **Environment Variables**, add:
   - Key: `ANTHROPIC_API_KEY`
   - Value: your key from Step 1
5. Click **Deploy**

✅ Done! Vercel gives you a public URL like `https://interview-agent-xyz.vercel.app`

---

## 💻 Run locally

```bash
npm install
# Add your key to .env.local:
# ANTHROPIC_API_KEY=sk-ant-your-key-here
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## How to use

1. **Paste your resume** in the left sidebar
2. **Paste the job description** below it
3. **Press the mic button 🎤** when the interviewer asks a question
4. The AI generates a tailored answer in real time
5. Or **type the question manually** and press Enter

---

## Project structure

```
interview-agent/
├── src/app/
│   ├── page.js               # Entry point
│   ├── layout.js             # HTML layout + fonts
│   ├── globals.css           # Global styles
│   ├── InterviewAgent.js     # Main UI component
│   └── api/chat/
│       └── route.js          # ← Secure API route (key stays server-side)
├── .env.local                # Your API key (never committed to git)
├── .gitignore                # Ignores .env.local
└── package.json
```

> 🔒 Your API key is only used server-side in `api/chat/route.js` — it's never exposed to users.
