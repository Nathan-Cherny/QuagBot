# QuagBot #

**Q**uality
**U**nderstanding of
**A**merica
**G**enerator
Bot

<img src=".\quagbot\public\QuagBotLogo.png" alt="QuagBot is the best" width="200" />


QuagBot is a dynamic RAG system that allows users to ask any question about the Revolutionary War and receive creditable answers with accredited, cited sources.

https://quagbot.onrender.com

# Features #

# Bugs #

# How To Build #

### Steps ###

To visit QuagBot, simply go to our deployed application at https://quagbot.onrender.com. If you would like to run QuagBot locally, you can do the following...

### 1: Clone the application ###
* Navigate to a folder on your computer
* Make sure Git is installed
* Run `git clone https://github.com/Nathan-Cherny/QuagBot/`
* `cd` into the folder

### 2: npm installation ####
* `cd` into the inner `QuagBot` folder (the one that contains `package.json`). Do not attempt to run this in the root folder.
* Make sure you have npm and Node.js 22.15+ installed (run `node --version` to check)
* Run `npm install` to install all libraries that we use for the project
    * Optional: `npm ci` installs the exact versions in `package-lock.json` and is the cleaner choice for a fresh setup

### 3: env variables ###
* Locate the `.env.example` file in the QuagBot directory
* Copy it to `.env.local` (`.env.example` -> `.env.local`)
    * macOS / Linux / Git Bash: `cp .env.example .env.local`
    * Windows Command Prompt: `copy .env.example .env.local`
    * Windows PowerShell: `Copy-Item .env.example .env.local`
* The example file already contains everything needed to sign in and chat (the Supabase URL and publishable key, and the `AI_API_URL` for our AI backend), so you usually do not need to change anything.
* Add a developer key if authorized. This will allow you upload files as part of the dynamic RAG system. Set it as `DEVELOPER_UPLOAD_API_KEY=` in `.env.local`. Uploading also requires being signed in with a **teacher** account.

| Variable | Required | What it does |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project used for accounts, classrooms and profiles |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase publishable key (safe to expose to the browser; never use a secret / service_role key here) |
| `NEXT_PUBLIC_API_URL` | Yes | Server-only address of the AI backend that answers questions. Use `https://runberry-694004167309.us-east4.run.app` |
| `AI_MAINTENANCE_MODE` | No | Set to `true` to pause all outgoing AI calls (chat falls back to prepared answers) |
| `NEXT_PUBLIC_PDF_CITATIONS_ENABLED` | No | Leave `false` until the AI backend supports PDF-scoped citations |
| `DEVELOPER_UPLOAD_API_KEY` | No | Lets approved teachers upload shared source PDFs to the dynamic RAG system |

### 4: Build and run the application ###
* Assure that you are in the QuagBot folder. Not Sources or Textbook PDFs.
    * Note: the Sources/ folder is all of our data for the static RAG system, publically available for parsing.
    * Note: the Textbook PDFs/ is all of the textbooks we have used. Parsed textbooks/ are what the JSONs in the Sources/ folder reference. Problem Parsing textbooks/ are textbooks that are great, but difficult for a computer to parse. The rest are textbooks available to test the dynamic RAG functionality.
* Run `npm run build` to create an optimized production build
* Run `npm start` to serve the production build
    * For development with hot reloading, skip the build and run `npm run dev` instead
* Navigate to localhost:3000
* Create an account (or sign in) and ask QuagBot a question about the Revolutionary War
* Enjoy QuagBot!

### Optional: run the checks ###
* `npm test` runs the automated tests against a temporary local server (no live AI service needed)
* `npm run lint` runs ESLint
* `npm run test:ai` runs a live smoke test against the AI backend using the values in `.env.local`

## Requirements ##

* **Node.js 22.15 or newer**
* **npm** (included with Node.js)
* **Git**, to clone the repository
* **An internet connection.** QuagBot uses hosted services for accounts (Supabase) and for answering questions (the AI backend), and `npm run build` downloads the Geist fonts from Google Fonts.
* **A free port 3000** on your machine
* **A modern web browser** such as Chrome, Firefox, Safari or Edge
* **A QuagBot account.** Create one from the sign-up page. A teacher account is needed for classroom tools and shared source uploads.
* *Optional:* a developer key (`DEVELOPER_UPLOAD_API_KEY`) if you want to upload PDFs to the dynamic RAG system

## Troubleshooting ##

**`npm` says it cannot find `package.json` (ENOENT)**
You are in the wrong folder. Run npm commands from the inner `QuagBot` folder, not the repository root, `Sources/` or `Textbook PDFs/`.

**Install or build errors that mention the Node version**
Check `node --version`. QuagBot needs Node.js 22.15 or newer.

**`npm run build` fails with "Failed to fetch Geist Mono from Google Fonts"**
The build needs to reach `fonts.googleapis.com`. Check your internet connection, VPN or firewall, or set `HTTP_PROXY` / `HTTPS_PROXY` if you are behind a proxy, then run the build again.

**I changed `.env.local` but nothing happened**
Environment variables are read at startup. Stop the server and restart it (`npm run dev`, or build again and `npm start`). Also make sure the file is named exactly `.env.local` and sits in the inner `QuagBot` folder.

**I cannot sign in or the page shows Supabase errors**
Confirm `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are present in `.env.local` and that they are the publishable key, not a secret key.

**Questions are not answered, or the chat shows a maintenance / limited capabilities notice**
Check that `AI_API_URL` is set and reachable, and that `AI_MAINTENANCE_MODE` is `false`. If the AI service fails, QuagBot falls back to prepared answers and waits about 30 seconds before trying the AI backend again, so wait a moment and use **Try again**.

**Uploading a PDF says shared library uploads are unavailable or require teacher access**
Set `DEVELOPER_UPLOAD_API_KEY` in `.env.local`, restart, and sign in with a teacher account. Uploads must be PDF files, with a total size under 9 MB per upload.

**Port 3000 is already in use**
Stop the other program using it, or pick another port, for example `npm run dev -- -p 3001` or `npm start -- -p 3001`, then open that port in your browser.

**The `cp` command is not recognized (Windows)**
Use `copy .env.example .env.local` in Command Prompt or `Copy-Item .env.example .env.local` in PowerShell.

**A shared chat link does not open on another device**
Links that start with `localhost` only work on the computer running the app. Share chats from the deployed site at https://quagbot.onrender.com instead.

**Still stuck?**
Delete the `node_modules` folder and `.next` folder, run `npm ci`, and try again. If the problem continues, open an issue on the GitHub repository.
