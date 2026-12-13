# Prompts used to build LIFEBridge AI (13 Dec 2026, in-window)

Code was AI-generated during the PromptWars x NEXORA window from these prompts, then reviewed and tested.

1. "Challenge: LIFEBridge AI crisis assistant, choose ONE vertical. Pick the vertical with the richest demonstrable features and lowest safety risk, and justify it." → Disaster Response Assistant.
2. "Design a deterministic, auditable severity engine: exposure, trend, vulnerable people, alone, no water/power, night. Every point explained. Red-flag phrases force CRITICAL + call 112 regardless of score."
3. "Write per-disaster action plans (flood, heatwave, cyclone, earthquake): Do now / Do NOT / Next hour / Tonight + checklist, escalated by severity. Short, low-literacy-friendly sentences, India context (112/108)."
4. "Build a single-page app: crisis picker, 4-question context chat with quick replies + free text + voice, severity meter with text alternative, plan cards, SOS copy/WhatsApp, print, read-aloud."
5. "Add nearest help (simulated, clearly labelled) sorted by haversine distance with Google Maps links, and live Open-Meteo weather risk with cache, timeout and labelled fallback."
6. "Add English/Hindi/Gujarati UI strings; keep safety logic language-independent."
7. "Add optional Gemini rephrase with the user's own key (session storage only, sent only to Google); Gemini simplifies wording, never changes safety steps."
8. "Security + accessibility pass: escape all interpolation, CSP, aria-live, skip link, focus states, labelled controls."
9. "Write tests.js (Node, no dependencies) covering escaping, severity bands/caps, red flags, plans, haversine, weather risk, SOS, detection — plus a visible in-app self-test panel running the same logic."
10. "Strict-judge review: find flaws in alignment, safety, code quality, efficiency, testing, accessibility; fix the worst before submitting."
