# BriefReady
Turns a pasted client request into a quote-backed draft brief without presenting assumptions as facts.

Live: https://briefready-1sox.onrender.com (first load may be slow)

## Run locally
1. Install Node.js 24 or 26 LTS and Git.
2. `git clone https://github.com/gaargipatil-cloud/BriefReady.git`
3. `cd BriefReady/briefready`
4. `node server.js`, then open http://localhost:3000

No package installation or API key is needed for rule-based mode.

### Optional AI mode
Copy `.env.example` to `.env`, set `GEMINI_API_KEY=your-key`, then run `node --env-file=.env server.js`. Never commit `.env`.

## Use
1. Choose a project type, paste a request and select Analyse request.
2. Check Findings, then the Brief and Checklist.
3. Send the question pack. Paste the reply as `5B` or `1: answer`, and approve each update.
4. Save an agreement snapshot.

## Test
`node test.js` checks sample cases for the basic keyword rules.

## Limitations
Rules rely mostly on English keywords (only limited Hinglish, such as "jaldi"), so unusual wording and dates can be missed. Names are not masked before AI calls. Snapshots are not signed contracts.

## Disclosure
Claude (Anthropic) generated the starter code, theme, Round 3 feature code, test cases and documentation drafts.