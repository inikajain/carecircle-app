# CareCircle

A responsive family-care dashboard built with React, TypeScript, Vite, and Supabase. It includes Overview, Medicines, Health, Diary, Visits, Care AI, and Care plan screens, plus responsive mobile navigation.

## Run it

1. Install Node.js LTS if it isn't already installed.
2. Extract this folder.
3. In this folder, copy `.env.example` to `.env.local`.
4. Add your existing Supabase project URL and **anon/public key** to `.env.local`. Never put a service-role key in a browser app.
5. Open a terminal in this folder and run:

   ```bash
   npm install
   npm run dev
   ```

6. Open the local URL printed by Vite.

## Reusing your existing CareCircle backend

- Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the same project used by your existing CareCircle app.
- The AI page calls your deployed Supabase Edge Function named `carecircle-ai` by default. If you named it differently, change `VITE_CARECIRCLE_AI_FUNCTION`.
- The existing function must accept `{ message, history }` and return a string under `reply`, `response`, `text`, or `answer`. If your function returns a different shape, update `src/lib/ai.ts` to match it.
- Supabase Auth sign-in/sign-up are wired. Sign-up assigns the initial `parent` role as user metadata; adapt this to your existing onboarding/role model before production.

## Important data note

The original database table schema was not included in this package, so this new UI does **not** guess table names or silently write health information to unknown tables. Medicine checkmarks, health entries, diary entries, and care-plan checklist state currently live in browser memory for the active session. They are interactive for preview, but refresh clears them. The family/visit booking actions are clear placeholders until connected to your existing schema.

To finish the real data integration, connect each feature to the exact tables and row-level security policies in your existing Supabase project. Do not store real medical information in local-only demo state.

## Build for deployment

```bash
npm run build
npm run preview
```

The `dist/` directory is the production website output. You can deploy it to Vercel, Netlify, or another static host after setting the environment variables in the host's project settings.

## Health and safety

CareCircle AI provides general information and planning help. It must not diagnose, prescribe, or suggest medication changes. Keep your Edge Function's safety rules and rate limits enabled. For emergencies in India, call 112.
