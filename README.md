# 🛟 LIFEBridge AI — Disaster Response Assistant

**PromptWars x NEXORA (Hack2Skill) · Challenge: "LIFEBridge AI: Turning Real-World Crises into Action"**
**Chosen vertical: 1 — Disaster Response Assistant** (floods, heatwaves, cyclones, earthquakes)
Built by **Swarnnim Agnihotri** · 13 Dec 2026, in-window · 100% AI-generated code (prompts in [`PROMPTS.md`](PROMPTS.md))

> In a crisis, clarity saves lives. LIFEBridge asks 4 quick questions and turns the answers into a calm, step-by-step plan for the **next 10 minutes, 1 hour and tonight** — with nearest shelter / hospital / relief help, live weather risk, an SOS message, and Hindi + Gujarati support.

## Live demo
Deployed link is submitted on the Hack2Skill dashboard (GitHub Pages). Open `index.html` locally too — no build step, no dependencies.

## How it works
1. **Pick the crisis** (flood / heatwave / cyclone / earthquake) or just type/speak it in your own words — keyword detection routes you.
2. **Context-aware chat**: where you are (safe → trapped), trend (better/worse), who is with you (child/elderly/ill, alone), what you lack (water, power). Follow-ups adapt to answers.
3. **Transparent severity engine** (`logic.js`): every point is explained in plain words ("You are inside the affected area (+35)…"). Red-flag phrases (*trapped, chest pain, cannot breathe…*) force **CRITICAL + "Call 112 now"** whatever the score — safety beats scoring.
4. **Action plan**: Do now / Do NOT / Next hour / Tonight + emergency checklist, generated per disaster, escalated by severity. Read-aloud (speech synthesis), print, copy/WhatsApp SOS with location.
5. **Nearest help**: shelters, hospital, relief kitchen, ambulance point sorted by real haversine distance, each with a Google Maps link. *Demo/simulated locations, labelled as such everywhere — verify locally.*
6. **Live weather risk**: keyless Open-Meteo current conditions (temperature, rain, wind) → risk level with reasons. 10-minute cache, 6-second timeout, labelled fallback when offline; refreshes when the tab becomes visible again.
7. **Multilingual + voice**: English / हिन्दी / ગુજરાતી UI, voice input (SpeechRecognition where supported) and read-aloud in the chosen language.
8. **Optional Gemini rephrase**: paste your *own* free Google Gemini API key and Gemini rewrites the plan in simpler words. It never changes safety steps; the key lives only in tab session storage and is sent only to Google. Without a key, everything still works — deliberately, so the app works in a real low-bandwidth crisis.

## Architecture
| File | Role |
|---|---|
| `index.html` | Semantic, accessible page (skip link, aria-live chat, labelled controls, CSP meta) |
| `styles.css` | Mobile-first, high-contrast, print stylesheet for the checklist |
| `logic.js` | **Pure decision logic** — severity, plans, haversine, weather risk, SOS, escaping. No DOM, no network. Shared by browser + Node tests |
| `app.js` | DOM, chat state machine, cached/timed-out fetch, i18n, voice, optional Gemini |
| `tests.js` | Full Node test suite (`node tests.js`) |
| `PROMPTS.md` | The prompts used to generate this project |

**Why a rule engine first, Gemini second?** In an emergency the same answers must always give the same auditable plan, offline, in milliseconds. Gemini is used where it is strongest — simplifying language — never to invent safety steps. This is the responsible-AI choice, and the disclaimers in the UI say so.

## Testing (two layers, both visible)
- **In-app self-test panel** on the page runs 14 checks on load against the exact logic that builds your plan and shows pass/fail counts.
- **`tests.js`** in the repo root: 26 assertions — escaping/XSS, red-flag override, severity bands + caps, plan completeness for all 4 disasters, template immutability, haversine accuracy, nearest-place sorting/guards, weather-risk bands + missing-data fallback, SOS content, disaster detection. Run: `node tests.js` → exit 0 = all pass.

## Security & accessibility
- All interpolated data escaped (`escapeHtml`); strict Content-Security-Policy; external links `rel="noopener noreferrer"`.
- No secrets in code; optional Gemini key is user-supplied, session-only, clearable.
- Accessibility: skip link, focus-visible outlines, aria-pressed crisis cards, aria-live chat/alerts, text alternative for the severity meter, labelled inputs, large tap targets, low-literacy-friendly short sentences.

## Assumptions
- One vertical only, per the challenge: Disaster Response. Medical content is limited to "call 112" escalation — no diagnosis.
- Shelter/hospital points are simulated around 8 Indian cities (labelled demo data); weather is real (Open-Meteo). Emergency numbers: 112 (all-India), 108 (ambulance).
- Location is opt-in (browser geolocation) or city-level; nothing is sent to any server except Open-Meteo (coordinates of the chosen city) and, only if the user adds a key, Google Gemini.

## Run locally
```bash
node tests.js          # verify logic
python3 -m http.server # then open http://localhost:8000
```
