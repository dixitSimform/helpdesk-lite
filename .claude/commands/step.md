---
description: Build the next (or a given) HelpDesk Lite roadmap step
argument-hint: <step number, or leave empty for the next step>
---

Build **Step $ARGUMENTS** of `docs/ROADMAP.md`. If no step number was given, use the first step in the status table that isn't marked Done.

1. Read `CLAUDE.md` and the step's full section in `docs/ROADMAP.md`. Check that every earlier step is marked Done; if one isn't, tell me and ask whether to continue.
2. Before writing code, give me a short plan: whether the step touches the **server**, the **client** or both; the files you'll create or change; and the tracker day (or "Backend") each one practises. Then go ahead without waiting, unless something in the spec is unclear, conflicts with the existing code, or doesn't match the installed package versions, in which case ask first.
3. Implement **only** this step, following the rules in `CLAUDE.md`, with the one-line learning comments (`// Day N – …` in the client, `// Nest – …` or `// HTTP – …` in the server).
4. Run the checks from `CLAUDE.md` for the parts you touched. If the step changed the API, start the server and test the new endpoints with `curl -i` (sign in first when they're protected), and report the status codes you actually got. Fix anything that fails.
5. Mark the step **Done** in the status table in `docs/ROADMAP.md`.
6. Commit with the step's exact commit message.
7. End with the learning summary from `CLAUDE.md`, including the step's manual checks as a checklist for me.
