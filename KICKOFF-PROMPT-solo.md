# Solo Kickoff Prompt

Paste this into Claude Code at hour 0:00, after you have CLAUDE.md and PRD-the-game-solo.md in the repo root.

---

```
I'm building "The Game" solo at a hackathon. 1 hour budget. Live demo at the end.

Read these files in order before writing any code:
1. CLAUDE.md (build order, file list, hackathon rules)
2. PRD-the-game-solo.md (full scope, demo flow, build timeline)

Then confirm:
- The 5 files I'm building, in order
- The build timeline (cache first, API second, UI third)
- The mode behavior (family vs 21plus tone)

Once confirmed, start at 0:00–0:05 and hand-write the cached fallback game at /lib/cache/demo.json. This is my demo safety net. Build it before anything else, even though it feels backwards.

Then move to the API layer (0:05–0:20), then the single-page UI (0:20–0:50).

Do not pause to ask permission for design choices, naming, styling, or layout. Make the call and ship. Only stop and ask if:
- A piece of the PRD or CLAUDE.md contradicts itself
- You hit a blocker with no obvious workaround
- A dependency needs to be added (I'll approve)

Commit every 15 minutes. No Co-Authored-By trailers. Single-author commits in my voice.

No em dashes anywhere. First-person "I" in commits.

Start now with /lib/cache/demo.json.
```
