# Backend TODO from the frontend

For: Sena. Things the frontend needs that docs/openapi.yaml does not have yet. Until they exist, the frontend
fakes them in `frontend/src/services/` (browser storage), so the data only lives on one device.
Checked against openapi.yaml 1.0.0 on 2026-12-20.

## Priority
- **Must:** user profile fields (gender, profession, bio, avatar, area); hangout `startsAt` plus place and
  coordinates; account type (person/business) plus `isPartner`; a places list.
- **Nice:** deals, `isPremium`, spot noise rating, "showed up N times" count, business dashboard endpoint
  ("hangouts planned at my place").

## Already there (no work needed)
- Group size: `maxParticipants` (2–20) and `participantCount` on Hangout. The frontend only offers 2–6.
- "Did you meet up?": `GET /me/pending-feedback`, `POST /hangouts/{id}/feedback`.

## Missing

### User profile
- [ ] `gender`: enum male / female / other, required at sign-up. Only the user themselves sees it; never send it in other users' data.
- [ ] `profession`: optional string.
- [ ] `bio` ("about me"): optional, max 150 characters.
- [ ] `avatar`: an uploaded photo (URL) or the id of an illustrated avatar. Needs an upload endpoint or an avatar id field.
- [ ] `area`: required at sign-up, a district/city name or rounded coordinates. Private to the user (used for "nearest first").
- [ ] Register and `PATCH /me` should accept these, and `GET /me` should return them.
- [ ] Public host fields on Hangout `host` and on participants: avatar, profession, bio. Not gender or area.
- [ ] Home cards show the host's profession and a coarse area label (district/city only, never coordinates). Please expose `profession` and `area` (label only) on Hangout `host`. Until then the cards simply omit them.

### Hangouts
- [ ] Place reference: `placeId` (from a places list) instead of, or next to, free-text `meetingPoint`.
- [ ] Coordinates (`lat`, `lng`) on Hangout for the map, taken from the place.
- [ ] `startsAt` (today or tomorrow): hangouts currently start when they are created.

### Business accounts
- [ ] Account type: `person` or `business` at register.
- [ ] Business fields: business name, category, full address, coordinates, optional description and logo.
- [ ] `isPartner` flag (Free listing vs Partner). No real payments: "Subscribe" just sets the flag.
- [ ] Endpoint for "hangouts planned at my place" for the business dashboard.

### Places
- [ ] Places model and `GET /places` (name, category, address, lat/lng, linked business if any, partner flag).
      For now the frontend uses a hand-picked list in `frontend/src/data/places.ts`.

### Deals
- [ ] Deals model: business, title, description, category, validFrom, validUntil, auto-expiry.
- [ ] Endpoints: create/list/delete for businesses, list for Premium users.
- [ ] User `isPremium` flag (Premium sees deals). No real payments.

### Feedback and ratings
- [ ] Spot noise rating on feedback: `noise` enum QUIET / AVERAGE / TOO_LOUD, optional.
- [ ] Aggregate per place, e.g. `usuallyQuiet: boolean`, for "Usually quiet 🤫" on place cards.
- [ ] "Showed up N times": count of `met = true` per user, on host data.
