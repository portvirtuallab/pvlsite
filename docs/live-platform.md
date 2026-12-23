# Live Platform: data and API

The page `training-access.html` works with two adapters (`app/src/platformApi.ts`).

| Situation | What happens |
|---|---|
| `<meta name="pvl-api">` is empty, on GitHub Pages or localhost | Preview with fictional codes, labelled on screen |
| `<meta name="pvl-api">` is empty, on any other domain | Closed. No code works |
| `<meta name="pvl-api">` has a URL | Every check goes to that API |

The API and the Sheet do not exist yet. The preview does not protect anything: its codes are public and open nothing real.

## Private Google Sheet (fictional examples)

**Access**

| grant_id | code_verifier | institution | group | role | start | expiry | status |
|---|---|---|---|---|---|---|---|
| G-001 | (salted hash) | Example Institute | Group A | student | 2027-01-10 | 2027-06-30 | active |
| G-002 | (salted hash) | Example Institute | Teaching team | trainer | 2027-01-10 | 2027-06-30 | active |
| G-003 | (salted hash) | Example College | Closed group | student | 2026-01-10 | 2026-06-30 | revoked |

**Grants**

| grant_id | resource_id |
|---|---|
| G-001 | open-lab |
| G-001 | repository |
| G-002 | chiron |

**Catalog**

| resource_id | parent | type | label | language | module | company | destination | icon | audience | active |
|---|---|---|---|---|---|---|---|---|---|---|
| open-lab | | space | Open Lab | en | | | /open-lab | lab | student | yes |
| guide-01 | repository | Guide | Reading a client request | en | Commercial | Playforwarding | (private URL) | | student | yes |
| teach-01 | repository | Teaching guide | Running the debrief | en | Commercial | All | (private URL) | | trainer | yes |

**Events**: event_id, title, start, end, language, registration_url, public (yes or no).
**Network**: institution_id, name, country, city, sector, logo, public (yes or no).

## API

| Request | Answer |
|---|---|
| `POST /session` with `{ "code": "..." }` | Session, and an HttpOnly, Secure cookie |
| `GET /me` | Session, or 401 |
| `GET /launch/:id` | `{ "url": "https://..." }`, or 403 |
| `GET /catalog` | Resources this group may see |
| `DELETE /session` | 204 |

A session is `{ institution, group, role, until, spaces: [{ id, label, text, icon, state, href, note }] }`. `icon` is an SVG path.

Rules for the server:
- Check status, dates and grant in the Sheet on every request, not only at sign-in.
- Never return the code verifier, other groups, or a destination the group cannot open.
- Limit attempts by address and answer 429.
- Accept cookies only from the site's own origin (CORS and SameSite).
- Trainer solutions need individual institutional sign-in. A group code does not prove who someone is.

## Demo form

`demo.html` sends JSON to `<meta name="pvl-demo-endpoint">`: name, email, institution, country, profile, ask, message, from, consent, website. `website` is a trap for bots: discard the request if it has a value. The server sets the recipient. While the meta tag is empty, the form sends nothing and says so.
