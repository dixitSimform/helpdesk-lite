---
description: Walk through a completed HelpDesk Lite step and quiz me on my own code
argument-hint: <step number, or leave empty for the last completed step>
---

Review **Step $ARGUMENTS** of `docs/ROADMAP.md` with me. If no step number was given, use the most recent step marked Done in the status table.

This is a learning review. **Don't change any code or files** unless I explicitly ask.

## Part 1: Walkthrough

1. Read the step's section in `docs/ROADMAP.md`.
2. Find the step's commit (match its commit message with `git log --oneline`), see what it changed (`git show --stat <hash>`), then read the files themselves.
3. Walk me through the changes in a sensible reading order:
   - **Server:** `schema.prisma` → DTOs → service → controller → module → `main.ts`, guards, filters
   - **Client:** types → config → api/services → utils → hooks/context → components → pages/routes
   - **Docs** last
   - For each file: its job in one sentence, then the important lines quoted as short snippets, each with a plain-language explanation.
   - Point out each concept the step practises, with its tracker day (e.g. "Day 23 – API service layer") or "Backend – …" for server concepts. Keep backend explanations practical: what it does and how it affects the API's behaviour, not NestJS theory.
   - Trace **one real user action** through the code from start to finish, including the HTTP request (method, URL, headers, body) and the response (status code, body), crossing into the server code where this step touched it. For example: "you click Save → `handleSubmit` → `ticketsApi.create` → `POST /api/tickets` with `Authorization: Bearer …` → `JwtAuthGuard` → `ValidationPipe` → `TicketsController.create` → `TicketsService.create` → Prisma → 201 → `navigate` → the detail page renders".
4. End Part 1 with "Ready for the questions?" and wait for my reply.

## Part 2: Questions

5. Ask the step's **review questions** from the roadmap, plus **two more** of your own about this code: one "what would happen if…" question and one "spot the bug" question (show a small, changed version of a real snippet from this step with one bug in it).
6. Ask **one question at a time** and wait for my answer before continuing.
7. After each answer, say whether it's ✅ correct, 🟡 partly right or ❌ not right, then give the complete correct answer in 2–4 sentences, referring to the actual code.
8. If I say "I don't know" or ask for a hint, give a hint first, and give the answer only if I'm still stuck.

## Part 3: Wrap-up

9. Finish with:
   - Score (e.g. 4/5, counting partly-right as half)
   - The 1–3 concepts I should revisit, each with a link to the official docs (react.dev, typescriptlang.org, developer.mozilla.org, reactrouter.com, tanstack.com/query, zustand.docs.pmnd.rs, docs.nestjs.com, prisma.io/docs)
   - Which tracker items this step lets me tick (or "none: backend step")
   - One sentence on what the next step will build
