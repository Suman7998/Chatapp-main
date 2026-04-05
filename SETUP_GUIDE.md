# ChatApp v2 — Complete Setup Guide
> Supabase + WebRTC + Admin Dashboard + File Sharing

---

## STEP 1 — Create Supabase Project
1. Go to https://supabase.com → Sign in → New Project
2. Choose any name (e.g. chatapp) and set a strong database password
3. Wait ~1 minute for the project to initialize

## STEP 2 — Run the SQL Schema
1. Supabase Dashboard → SQL Editor
2. Open and copy ALL contents of: supabase/schema.sql
3. Paste into SQL Editor → click Run
4. 6 tables will be created: users, rooms, room_members, messages, reactions, calls

## STEP 3 — Create Storage Bucket for Files
1. Supabase Dashboard → Storage → New Bucket
2. Name: chat-files
3. Turn on Public bucket → Save

## STEP 4 — Get Your API Keys
1. Supabase Dashboard → Project Settings → API
2. Copy: Project URL, service_role key, anon key

## STEP 5 — Edit backend/.env
Fill in your Supabase credentials:
  SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
  SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
  SUPABASE_ANON_KEY=YOUR_ANON_KEY
  JWT_SECRET=any_long_random_string

## STEP 6 — Install Dependencies (use CMD, not PowerShell)
  cd C:\Users\Lenovo\Desktop\Chatapp-main\backend
  npm install

  cd C:\Users\Lenovo\Desktop\Chatapp-main\frontend
  npm install

## STEP 7 — Seed the Database
  cd C:\Users\Lenovo\Desktop\Chatapp-main\backend
  node utils/seed.js

## STEP 8 — Start the App
  Terminal 1 (backend):  npm run dev  (from backend folder)
  Terminal 2 (frontend): npm run dev  (from frontend folder)
  Open: http://localhost:3000

---

LOGIN ACCOUNTS:
  Admin: admin@gmail.com  /  123
  User:  suman@gmail.com  /  123

URLS:
  /           Landing page
  /chat       Chat page
  /admin      Admin dashboard (admin only)

CALLING: Click phone/video icon in room header → start call
FILES:   Click paperclip icon in message input → upload up to 10MB
ADMIN:   Login as admin → go to /admin → 4 tabs with live data
