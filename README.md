# BriefReady
Turns a client request into findings, a draft brief, a checklist and questions.

## Run
1. Install Node.js LTS.
2. Without AI: node server.js
3. With AI: put your key in a .env file, then: node --env-file=.env server.js
4. Open http://localhost:3000

## Limitations
- Rule-based analysis works for English only and misses negations like "don't".
- AI output can be wrong. Review the draft before sending.
- On Gemini's free tier, use sample data only.