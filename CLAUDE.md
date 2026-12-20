# NowMates frontend: project notes

## What this is
NowMates is a website for spontaneous small-group meetups, for everyone (not only students). Main motto: fighting loneliness. Built with shy people in mind. Not a dating app. It's a prototype that a professor will test, so nothing may be hardcoded: real sign-up and login.

## Rules
- I only edit `frontend/` and `docs/FRONTEND_TODO_BACKEND.md`. Never edit backend code (src/, prisma/, tests/). If docker-compose.yml needs a `web` service, propose the change and wait.
- Branch: `branch/frontend`. Plan first (/plan), then build. Keep changes small.
- Stack: React + Vite + TypeScript, port 5173. API: http://localhost:3000, contract in docs/openapi.yaml. Chat: socket.io-client. The notification bell polls /notifications/unread-count.
- All API calls live only in `frontend/src/services/`. Screens never call fetch directly.
- If the API lacks a field or endpoint, fake it in the services layer (browser storage) and add a line to docs/FRONTEND_TODO_BACKEND.md for Sena.
- Never write prices, limits or labels inside screens. Use `frontend/src/config/`: plans.ts (prices shown as "$" and "$$$" only, no numbers), limits.ts (group size 2-6, default 4; about-me max 150 characters; minimum 3 interests).
- NO real payments. "Subscribe" only switches the account to Partner.
- Style: responsive, mobile-first website, centered content column on desktop. Purple accent #6c3fe8. Light and dark mode (switch in settings, default follows system). Calm, friendly tone.

## Decisions
- Sign-up in 3 steps with a progress bar. Switch at the top: person / business.
  1) name, email, password. 2) gender (male/female/other, required), profession (optional), about me (optional, counter), picture (optional: upload a photo or pick an illustrated avatar; default avatar if skipped). 3) interests (at least 3) and optional approximate area (district/city, rounded coordinates only, with a short explanation).
- Business sign-up: business name, category, full address, optional description and logo, then plan choice (Free listing / Partner $$$).
- Home: opens as a list. Greeting "Hi, {first name} 👋", List | Map switch, filter chips. Interest matches first, then nearest. Always-visible "+ Post" button, bell with unread badge.
- Map: real map (Leaflet + OpenStreetMap), from a hand-picked places list in frontend/src/data/places.ts. Business accounts get a pin; Partners get a bigger one. Meetup bubbles show time and activity.
- Post a hangout: category, title, place, time (today or tomorrow plus start time), group size 2-6, optional description (about 100 characters). Place: search box or map pin, only listed or public places, with the note "Meet in public places". No free pin anywhere.
- Hangout detail: host card (avatar, first name, profession, about me, "Showed up N times" badge built last), who's in, "I'm in" button (turns into "You're in ✓" with an Open chat button, plus Leave), ⋯ menu with Report and Block. Others never see gender or location.
- Chat: live group chat, text only, simple. Ice-breaker card pinned at the top with a "Send this question" button. Café: "What's your go-to coffee order?" Food: "What's your favourite comfort food?" Sports: "What sport did you love as a kid?" Games: "What game could you play forever?"
- After the hangout: a notification in the in-app bell opens a page with one big ✓ "Yes, I was there!" and a spot rating (Quiet / Average / Too loud). Place cards can show "Usually quiet 🤫".
- Profile: avatar, name, profession, about me, area, interests (edit), stats, My hangouts. Settings: account, notifications, light/dark/system, privacy and blocked users, delete account.
- Business pages: dashboard (status, active deals, hangouts planned at your place), post a deal (title, description, category, valid from/until, auto-expiry), settings.
- Deals for users are behind Premium. Free users only see an upgrade box, no blurred preview.