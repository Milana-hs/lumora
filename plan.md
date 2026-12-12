# Lumora — Website Sitemap & Page/Section Plan
### Loyola College Kerala — College Culturals

**Theme colors:** `#df2531` (45% opacity), `#df2531` (65% opacity), `#df5231`, `#ffffff`, `#000000`

> Note: Double-check `#00000` — it's a 5-digit hex, likely meant to be `#000000`.

---

## 1. Home
- Hero (Lumora logo/wordmark, tagline, event dates, countdown timer, primary CTA "Register Now")
- About Lumora (short blurb + Loyola College branding)
- Highlights/Stats strip (no. of events, colleges expected, prize pool, departments)
- Featured/flagship events carousel (e.g. football tournament, ideathon, escape rooms)
- Departments preview grid (links to each department's events)
- Sponsors/Partners strip
- Latest updates/announcements ticker
- Footer (contact, social, quick links)

## 2. Events (Hub Page)
- Filter/search bar (by department, category — competition/workshop/exhibition/online, date, venue)
- Event cards grid (name, department tag, date, short description, "View Details" + "Register")
- Most important page given the ~40+ events across departments

## 3. Event Detail (Template — one per event)
- Title, department, category tag
- Full description
- Date, time/duration, venue
- Team size / eligibility rules
- Rules & rounds breakdown (many events are multi-round — e.g. Fraud Detective, PitchVault)
- Prizes
- Registration CTA/form link
- Contact person for that event
- Related events

## 4. Departments/Schools
- Overview grid of all schools (Psychology, Social Work, Data Science, Commerce/Finance, Languages, HR, etc.)
- Each department can have its own sub-page or expandable section listing its events + stalls

## 5. Schedule/Timeline
- Day-wise tabs (10th / 11th / 12th Sept)
- Time-slot grid or agenda view per venue
- Filter by day/venue/department
- Downloadable PDF schedule option

## 6. Register
- General fest registration (delegate/participant pass)
- Per-event registration (linked from event detail pages)
- Team registration form (name, college, team members, event selection)
- Payment integration if applicable
- Confirmation/ticket generation

## 7. Stalls & Exhibitions
- Dedicated showcase page for stalls (Mind Cave, Book Haven, German Culture Corner, Thrift Store & Mystery Box, Department stalls) with images/descriptions and location map pins

## 8. Gallery
- Photos/videos (pre-event teaser content, populated live during fest)
- Category tabs (events, stalls, campus, behind-the-scenes)

## 9. Sponsors
- Tiered sponsor logos (Title, Gold, Silver, Partners)
- Sponsor benefits/CTA for prospective sponsors (if still fundraising)

## 10. Venue/Campus Guide
- Campus map with venue pins (Education Theatre, Sutter Hall, FYUGP block, School Ground, Computer Labs, etc.)
- Directions, parking, accommodation info for outstation participants
- Food/stall zones

## 11. Team/Organizers
- Faculty coordinators, student core committee, department-wise event coordinators with contact info

## 12. Contact/FAQ
- FAQ accordion (accommodation, team size limits, on-spot registration, payment queries)
- Contact form + phone/email
- Social media links, location map

## 13. Admin Dashboard
- Event management (CRUD)
- Registration management/exports
- Announcements/ticker control
- Gallery upload
- Sponsor management
- Schedule editor
- Analytics (registrations per event, footfall)

---

## Cross-Cutting Components (appear across pages)
- Sticky nav with mega-menu for Departments/Events (given event volume, a mega-menu beats a flat list)
- Announcement bar for last-minute updates (venue changes, etc.)
- Countdown widget (reusable across pages)
- Social proof strip (past edition highlights, if Lumora has run before)

---

## Color Usage Notes
- `#df2531` (45% / 65% opacity) will render very differently depending on background (white vs black) — test against actual hero imagery before locking as fixed design tokens.
- `#df5231` works well as a secondary accent/warm contrast to the primary red.
- Keep `#ffffff` / `#000000` as base text/background pairing depending on section (light vs dark sections).