# MakerMind: A Privacy-Preserving AI Assistant Platform for Library-Based Maker Programs with Children

MakerMind connects children (ages 6–12) with an AI learning companion called **Sparky** during maker-based STEM activities in public libraries. Librarians manage sessions, and researchers collect interaction data for analysis.

---

## Table of Contents

- [MakerMind: A Privacy-Preserving AI Assistant Platform for Library-Based Maker Programs with Children](#makermind-a-privacy-preserving-ai-assistant-platform-for-library-based-maker-programs-with-children)
  - [Table of Contents](#table-of-contents)
  - [What This Platform Does](#what-this-platform-does)
  - [The Two Roles](#the-two-roles)
  - [Prerequisites](#prerequisites)
  - [Step 1 — Set Up the Database (Neon)](#step-1--set-up-the-database-neon)
    - [1.1 Create a Neon Account](#11-create-a-neon-account)
    - [1.2 Create a New Project](#12-create-a-new-project)
    - [1.3 Get Your Database Connection String](#13-get-your-database-connection-string)
  - [Step 2 — Set Up OpenAI API](#step-2--set-up-openai-api)
    - [2.1 Create an OpenAI Account](#21-create-an-openai-account)
    - [2.2 Create an API Key](#22-create-an-api-key)
  - [Step 3 — Clone and Configure the Project](#step-3--clone-and-configure-the-project)
    - [3.1 Clone the Repository](#31-clone-the-repository)
    - [3.2 Install Dependencies](#32-install-dependencies)
    - [3.3 Create the Environment File](#33-create-the-environment-file)
    - [3.4 Set Up the Database Tables](#34-set-up-the-database-tables)
    - [3.5 Seed the Default Activities](#35-seed-the-default-activities)
  - [Step 4 — Run the Project Locally](#step-4--run-the-project-locally)
  - [Step 5 — Deploy to Vercel (Optional)](#step-5--deploy-to-vercel-optional)
    - [5.1 Push to GitHub](#51-push-to-github)
    - [5.2 Deploy on Vercel](#52-deploy-on-vercel)
    - [5.3 Add Environment Variables to Vercel](#53-add-environment-variables-to-vercel)
  - [How to Run a Library Session](#how-to-run-a-library-session)
    - [Before the Session (Librarian)](#before-the-session-librarian)
    - [Starting a Session](#starting-a-session)
    - [Joining as a Child](#joining-as-a-child)
    - [During the Session](#during-the-session)
    - [After the Session](#after-the-session)
  - [Exporting Research Data](#exporting-research-data)
  - [The 5 Default Activities](#the-5-default-activities)
  - [Troubleshooting](#troubleshooting)
  - [Research Team](#research-team)

---

## What This Platform Does

MakerMind is a web application that runs in any browser. No app installation is needed. During a library session:

- The **librarian** creates a session and gets a 4-digit code
- **Children** enter that code to join
- Children chat with **Sparky**, an AI buddy that guides them through maker activities using a Design Thinking framework (Brainstorm --> Design --> Make --> Test)
- Sparky can generate images to help children visualize their designs
- The librarian monitors all participants in real time and can broadcast notes
- After the session, all chat data can be exported as a CSV for research analysis

---

## The Two Roles

| Role          | What They Do                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Librarian** | Registers their library, creates sessions, assigns activities, monitors participants, sends broadcast notes, exports data |
| **Child**     | Enters the session code, chats with Sparky, progresses through maker activity phases                                      |

---

## Prerequisites

You need the following before starting. All of these are free:

- **Node.js v22 or higher** — download from [nodejs.org](https://nodejs.org)
- **Git** — download from [git-scm.com](https://git-scm.com)
- **A Neon account** (free PostgreSQL database) — [neon.tech](https://neon.tech)
- **An OpenAI API account** (paid, for Sparky AI and image generation) — [platform.openai.com](https://platform.openai.com)

To check if Node.js is installed, open your terminal and run:

```bash
node --version
```

It should show `v22.x.x` or higher. If not, download and install Node.js first.

---

## Step 1 — Set Up the Database (Neon)

Neon is a free cloud PostgreSQL database. MakerMind uses it to store all session data, messages, and participant information.

### 1.1 Create a Neon Account

1. Go to [neon.tech](https://neon.tech)
2. Click **Sign Up** and sign in with your GitHub account
3. This is completely free — no credit card required

### 1.2 Create a New Project

1. Once logged in, click **New Project**
2. Name it `makermind` or anything you want to name it.
3. Choose the region closest to your location (e.g. `US East` for Oklahoma)
4. Click **Create Project**

### 1.3 Get Your Database Connection String

1. After the project is created, you will see a **Connection Details** panel
2. Click **Connection string** tab
3. Copy the full connection string — it looks like this:

```
postgresql://username:password@ep-xxx-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require
```

4. Save this — you will need it in Step 3

> **Important:** Keep this connection string private. Do not share it or commit it to GitHub.

---

## Step 2 — Set Up OpenAI API

MakerMind uses OpenAI for two things:

- **Sparky's chat responses** (GPT-4o-mini)
- **Design image generation** (gpt-image-1)

### 2.1 Create an OpenAI Account

1. Go to [platform.openai.com](https://platform.openai.com)
2. Sign up or log in
3. Add a payment method under **Billing** — a minimum of $10 in credits is recommended

### 2.2 Create an API Key

1. Go to [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Click **Create new secret key**
3. Give it a name like `makermind`
4. Copy the key — it starts with `sk-proj-...`
5. Save it somewhere safe — you will only see it once

> **Important:** Keep your API key private. Do not share it or commit it to GitHub.

---

## Step 3 — Clone and Configure the Project

### 3.1 Clone the Repository

Open your terminal and run:

```bash
git clone https://github.com/OUHCIRGroup/makermind.git
cd makermind
```

### 3.2 Install Dependencies

```bash
npm install
```

This will take about 30 seconds.

### 3.3 Create the Environment File

Run this command in your terminal. Replace the values with your actual keys before pressing Enter:

```bash
cat > .env.local << 'EOF'
OPENAI_API_KEY=your-openai-api-key-here
DATABASE_URL=your-neon-connection-string-here
EOF
```

For example:

```bash
cat > .env.local << 'EOF'
OPENAI_API_KEY=sk-proj-abc123...
DATABASE_URL=postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require
EOF
```

Verify it was created correctly:

```bash
cat .env.local
```

You should see both lines printed in the terminal. If anything looks wrong, just run the `cat > .env.local` command again with the correct values.

> **Important:** The `.env.local` file is already in `.gitignore` so your keys will never be accidentally pushed to GitHub.

### 3.4 Set Up the Database Tables

Run this command to create all the required database tables in Neon:

```bash
npx prisma migrate deploy
```

You should see output like:

```
Applying migration `20260423001307_init`
Applying migration `20260423010916_add_librarian_auth`
...
All migrations have been applied.
```

### 3.5 Seed the Default Activities

Run this to add the 5 default maker activities to the database:

```bash
npm run seed
```

You should see:

```
Inserted: Paper Roller Coaster
Inserted: Squishy Circuits
Inserted: How Algorithms Work
Inserted: Stories into 3D
Inserted: Board Game Designer
Seeding complete.
```

---

## Step 4 — Run the Project Locally

Start the development server:

```bash
npm run dev
```

Open your browser and go to:

```
http://localhost:3000
```

You should see the MakerMind welcome screen with two role cards.

---

## Step 5 — Deploy to Vercel (Optional)

To make the platform accessible online for your library sessions, deploy it to Vercel for free.

### 5.1 Push to GitHub

Make sure your code is on GitHub. If you cloned this repo, create a new repository and push:

```bash
git remote set-url origin https://github.com/your-username/your-new-repo.git
git push -u origin main
```

### 5.2 Deploy on Vercel

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub
2. Click **New Project**
3. Import your GitHub repository
4. Click **Deploy** — Vercel will build the project automatically

### 5.3 Add Environment Variables to Vercel

After deployment, you must add your environment variables:

1. Go to your project on Vercel
2. Click **Settings** → **Environment Variables**
3. Add these two variables:

| Name             | Value                       |
| ---------------- | --------------------------- |
| `OPENAI_API_KEY` | Your OpenAI API key         |
| `DATABASE_URL`   | Your Neon connection string |

4. Click **Save**
5. Go to **Deployments** → click **Redeploy** on the latest deployment

Your platform is now live at `https://your-project.vercel.app`

---

## How to Run a Library Session

### Before the Session (Librarian)

1. Open the platform in your browser
2. Click **I am a Librarian**
3. If first time: click **Register** tab
   - Enter your library name (e.g. "Norman Public Library")
   - Create a password
   - **Save the generated email and username shown** — you will need these to log in again
   - Click **I have saved my credentials** to proceed
4. If returning: click **Sign In** tab and enter your email and password

### Starting a Session

1. In your librarian dashboard, select an activity from the dropdown
2. Click **Generate Session Code**
3. A 4-digit code will appear (e.g. **7429**)
4. Share this code with children in the room

### Joining as a Child

1. Open the platform on a tablet or computer
2. Click **I am a Kid**
3. Enter the 4-digit session code
4. You will receive a unique participant ID (e.g. KID-4821)
5. Children can now chat with Sparky

### During the Session

- The child chats with Sparky and progresses through 4 phases: Brainstorm → Design → Make → Test
- The librarian can monitor all participants at **View Session**
- The librarian can send broadcast notes to all participants
- If a child asks Sparky to "draw it!" during the Design phase, an AI image will be generated

### After the Session

1. Click **Close Session** in the librarian dashboard
2. Click **Export Data** to download all chat data for research analysis

---

## Exporting Research Data

Each session can be exported as a CSV file containing:

| Column              | Description                              |
| ------------------- | ---------------------------------------- |
| `session_code`      | The 4-digit session code                 |
| `library_name`      | Name of the library                      |
| `activity_title`    | The maker activity used                  |
| `activity_category` | MAKING, CODING, SCIENCE, or ART          |
| `participant_code`  | Anonymous participant ID (e.g. KID-4821) |
| `participant_role`  | CHILD or CAREGIVER                       |
| `message_index`     | Order of message in conversation         |
| `sender`            | Participant code or "Sparky"             |
| `message_content`   | The actual message text                  |
| `timestamp`         | Date and time of message                 |
| `phase`             | BRAINSTORM, DESIGN, MAKE, or TEST        |

To export from the **session monitoring page**: click **Export Data** in the header.

To export from the **librarian dashboard**: click **Export Data** next to any closed session.

---

## The 5 Default Activities

| Activity             | Category | Ages | Description                                                          |
| -------------------- | -------- | ---- | -------------------------------------------------------------------- |
| Paper Roller Coaster | Making   | 6–12 | Build a roller coaster using paper, cardboard, tape, and marbles     |
| Squishy Circuits     | Science  | 6–12 | Create glowing sculptures using conductive clay and LED lights       |
| How Algorithms Work  | Coding   | 8–12 | Explore how algorithms work through everyday examples and flowcharts |
| Stories into 3D      | Art      | 6–12 | Turn a story into a 3D scene using cardboard and clay                |
| Board Game Designer  | Making   | 8–12 | Design and build a board game using paper and pencils                |

Librarians can also create custom activities tailored to their library community from the dashboard.

---

## Troubleshooting

**The page keeps loading and does not show anything**

Stop the server with Ctrl+C and run:

```bash
rm -rf .next
npm run dev
```

**Database connection error**

Check that your `DATABASE_URL` in `.env.local` is correct and includes `?sslmode=require` at the end.

**OpenAI API error**

Check that your `OPENAI_API_KEY` in `.env.local` is valid and your OpenAI account has credits.

**Image generation not working**

Make sure your OpenAI account has access to image generation models. Check [platform.openai.com/account/limits](https://platform.openai.com/account/limits).

**Prisma migration errors**

Run:

```bash
npx prisma generate
npx prisma migrate deploy
```

**Node version error**

Make sure you are using Node.js v22:

```bash
node --version
```

If you have nvm installed:

```bash
nvm install 22
nvm use 22
```

---

## Research Team

This platform was developed as part of the Summer AI Pilot project at the University of Oklahoma School of Library and Information Studies.

- **PI:** Dr. Jiqun Liu
- **PI:** Dr. Yong Ju Jung
- **GRA:** Nischal Dinesh

---
