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

## Chat ##
- **RAG System** Users can upload a prompt to QuagBot which will use pre-seeded data to formulate a response - QuagBot will NEVER reference a source that was not explicitly uploaded.
- **Dynamic RAG System** Users can attach a PDF to a message. This PDF will be analyzed and, if applicable to the Revolutionary War and the users query, used as a part of the response. The AI will not reference the source if it is not relevant to the Revolutionary War.
- **Practice Exams** Students can ask QuagBot, after enough questions are asked, to generate a practice exam based on the material that was discussed in the conversation. Users can customize the exam by selecting its difficulty on a level from 1-5, choose different types of questions in the exam, and select how many questions they'd like the exam to have.
- **Chat Settings** Students can customize the appearance of QuagBot's chats, including its colors, font family and font size. They can also select a 'complexity level,' ranging from Elementary to College, of how robust they would like QuagBot to respond for added flexibility.
- **Chat History** All conversations will be recorded and referenced at any point, across browsers. Once a user is signed in, when they log back in, they will be able to access all their conversations. Users can rename their conversations, which alongside the ability to search for conversations, allows users an added level of organization with QuagBot. Users can also sort their conversations, ranging from oldest to earliest, and vice versa. Users can also delete conversations.
- **Share & Export** Chats can be shared and accessed via a publicly accessible link. By clicking on a conversation and selecting "Share" QuagBot will generate a publicly accessible link that displays the conversation. Users can also download the conversation as a txt file.
- **Source citations.** Answers show which textbook sources were used, including the source file name and the matching excerpt.
- **Chat visibility.** When starting a chat, students choose **Personal** (private from teachers) or one of their classes. Only class chats are visible to that class's teacher.
- **Message limits.** Each account has a message limit. Students see a warning popup when they are running low and a clear message when they run out.
- **Cross browser deletion.** Deleting a chat on one browser now removes it on every other browser the student uses.

## Documents ##
- **PDF uploads.** Students can upload their own PDFs from the chat box or from the new **Documents** page and see processing status.
- **PDF previews.** Uploaded documents can be previewed in the app.
- **Ask in chat.** A document's **Ask in chat** button starts a question about that file.

## Accounts ##
- **Teacher and student accounts.** Signup now asks for an account type. Teachers are sent to the Faculty Dashboard and students to chat. The role is set once at signup and cannot be changed by the user afterward.
- **Two factor authentication.** Users can turn on TOTP two factor authentication from their profile and are asked for a code at login.
- **About page.** A new page explains the project and the team.

## Teacher dashboard ##
- **Classrooms and join codes.** Teachers create classrooms and get a unique 5 character join code. Codes skip look alike characters such as O/0 and I/1.
- **Joining a class.** Students join a classroom by entering the teacher's code. Wrong codes show an error, and only student accounts can join.
- **Roster.** Teachers see the students in each class and can refresh the list.
- **Student chat summaries.** Teachers click a student to see their class chats, then open a chat to get an AI summary of it. Teachers never see the raw messages, and summaries do not appear in the student's history or use the student's messages.
- **Usage analytics.** Teachers see class activity over 7, 14, or 30 days: active students, messages, practice exams, chats started, the busiest day, and messages by student per day.
- **Message limit settings.** Teachers can set the message count, how many days until it resets, automatic reset, the warning threshold, and whether students are blocked once they run out.
- **Access checks.** Teachers can only see students in their own classrooms. This is checked in the database on every request.

# Bugs #

## Known bugs ##
- **The "Export to PDF" feature sometimes fails.** If the chat history is longer than 50 messages, it can fail.
- **The bot occasionally hallucinates citations.** If the uploaded PDF is blurry, it's difficult to extract the text and the bot can get confused. To mitigate this flaw, we've added a warning banner advising users to upload clear, text-based PDFs only.
- **One unit test fails.** `npm test` passes 88 of 89 tests. The failing test, "preserves RAWBerry source metadata in both JSON replies and SSE completions," shows that source citations can be dropped from non streaming (JSON) replies. Streaming replies, which the chat uses by default, are not affected.
- **`npm run lint` reports 6 errors.** Five are unescaped apostrophes on the About page. One is a `setState` call inside an effect in `ClassroomWorkspace.jsx`. Neither stops the app from building or running.
- **Message limit settings are per student, not per class.** Teacher settings are saved on each student's profile. A student in two classes gets whichever teacher saved settings last. Saving settings also resets every student's remaining count to the full limit and changes the teacher's own limit.
- **Possible crash in the message limit check.** In `src/app/api/messages/route.js`, if `consume_chat_message` returns no row (for example, an account with no profile row), `data` is `null` and the route crashes instead of returning a clear error.
- **Low message warning is not fully tested.** The `X-QuagBot-Message-Warning` header is marked "not tested" in the code.
- **Teacher share code on the profile page.** The profile page still shows a "Teacher share code" row that reads an old field and always says "Unavailable." Teachers should use the join code on the Faculty Dashboard instead.

## Limitations ##
- **Anyone can sign up as a teacher.** There is no teacher verification step.
- **Signup role change is not in the migrations.** The `handle_new_user` change that sets `profiles.role` from the signup choice was applied directly in Supabase. Setting up a new database from `setup.sql` and `migrations/` alone will make every new account a student, so teachers will not be able to create classrooms until their role is changed by hand.
- **Classroom activities are not in the UI.** The database tables for classroom activities exist, but the pages for them were removed and `/activity-chat` redirects to `/classrooms`.
- **PDF specific answers are off.** Asking about one specific PDF is disabled (`NEXT_PUBLIC_PDF_CITATIONS_ENABLED=false`) until the AI backend supports it.
- **Shared chat links cannot be revoked.** A shared link is a snapshot stored in the URL, so it cannot be updated or taken back.
- **Retries can duplicate a backend turn.** If a response is lost and the question is retried, the AI backend may save the turn twice. The app does not show the question twice.
- **The 30 second AI cooldown is a convenience, not a hard limit.** Real usage limits come from the database message limit.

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
