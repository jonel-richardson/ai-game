# PRD — The Game (Solo, 1-Hour Build)

> Solo hackathon build. 1 hour. Live demo at the end.
> Cuts from the 4-person version: no Firebase, no multiplayer, no separate phases for each builder.
> What we keep: AI game master, Family/21+ mode toggle, role + mission + challenge + twist + reveal.

## Problem Statement

**Who is affected:** Groups doing the same party games every hangout — charades, Heads Up, drinking games. Static, predictable, peaks once and gets repetitive.

**What's broken:** Existing party games don't adapt to who's playing, where they are, or the vibe. Family game night and a chaotic 21+ hangout get the same prompts.

**How we know it's real:** Personal experience. Every party game I've played stalls after the first round.

## Target User

**Primary user:** A host running a party who wants something fresh every time, that fits the actual group.

**How they solve this today:** Charades, Heads Up, Cards Against Humanity. All static.

**User needs:**
- As a host, I need to set the tone (Family or 21+) so the game fits my group.
- As a player, I need a private secret role so I have something to play toward.
- As a group, we need challenges that feel specific to right now, not generic.

## Solution

**One-liner:** An AI game master turns your group into a covert mission. Pick Family Mode or 21+ Mode, pass the phone around, and the AI runs the whole game — roles, challenges, twists, and final results.

**Core demo flow (the 1-minute story):**
1. Open the app → enter player names + pick mode (Family / 21+) → tap Start
2. AI generates a scene + assigns each player a private role and secret mission
3. Pass the phone — each player taps their name, sees their role privately, taps Done
4. AI gives the group a shared challenge → everyone does it → tap Next
5. AI drops a twist → tap Next → second challenge → tap Vote
6. Tap who you think the Traitor is → AI reveals the result + group title

## Feature Scope

**P0 (must work for the demo):**
- [ ] Single-page app, no routing
- [ ] Setup screen: player name inputs (3-6 players) + mode toggle
- [ ] AI generates scene + role assignments + secret missions on Start
- [ ] Pass-the-phone role reveal (player taps their name → sees their role → confirms)
- [ ] Challenge screen with AI-generated challenge + Next button
- [ ] Twist screen with AI-generated twist
- [ ] Vote screen — tap a player's name to vote for the Traitor
- [ ] Reveal screen with AI-generated final result
- [ ] Mode controls AI tone end-to-end
- [ ] Pre-cached fallback game (1 cached session) in case API fails mid-demo

**Explicitly out of scope:**
- Multiplayer / Firebase / room codes
- Multiple devices syncing
- Accounts, login, persistence
- Timers
- Multiple location options (just hardcode "the room you're in")
- Polish beyond what fits in 60 minutes

## Data Sources

| Data | Source | Format | Auth |
|------|--------|--------|------|
| Game content | Claude API (claude-sonnet-4-20250514) | JSON via prompt | `ANTHROPIC_API_KEY` in .env.local |
| Fallback content | Local JSON file | JSON | None |

## Tech Stack

- **Frontend:** Next.js (already scaffolded) + Tailwind
- **State:** React `useState` only. No Zustand, no localStorage. The whole game lives in one component's state.
- **AI:** Claude API via `/app/api/generate/route.js`
- **Deploy:** Vercel (already connected)

## Demo Plan

**Hook (10 sec):** "I built an AI-powered party game that adapts to your group. Family mode for game nights, 21+ for chaos."

**Live demo (40 sec):** Pull out my phone, run a full game with the audience. 3 fake players, 1 round, watch the twist land.

**Close (10 sec):** "All AI-generated, all on one phone, no setup. The game master is the point."

**Backup if API fails:** Toggle to "Demo Mode" which loads the pre-cached session. Same flow, no live API calls.

## Build Timeline

| Time | Goal |
|------|------|
| 0:00–0:05 | Hardcode the cached fallback session as `/lib/cache/demo.json`. Safety net first. |
| 0:05–0:20 | Build the API route + 4 prompt functions. Test each one returns valid JSON. |
| 0:20–0:50 | Build the single-page UI. One component, switch screens with a `phase` state variable. Setup → RoleReveal → Challenge → Twist → Challenge2 → Vote → Result. |
| 0:50–0:55 | Push to Vercel. Test on phone. |
| 0:55–1:00 | Practice the 60-second demo on my phone. Toggle to Demo Mode for safety. |

## Risks

- [ ] **Claude API slow or fails.** Mitigation: cached fallback session, Demo Mode toggle.
- [ ] **JSON parsing fails.** Mitigation: every prompt enforces JSON-only output, wrap parsing in try/catch and fall back to cache.
- [ ] **Layout breaks on phone.** Mitigation: build mobile-first from the start, test on phone at hour 0:50, not 0:59.
- [ ] **Vercel deploy fails.** Mitigation: deploy at 0:50, not at 0:59. If it fails, demo on localhost via screen-share.
