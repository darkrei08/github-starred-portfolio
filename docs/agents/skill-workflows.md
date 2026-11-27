# Agent skill workflows

This repository is prepared for the installed planning and engineering skills. The local tracker configuration is the contract they consume.

## Wayfinder

Use `/wayfinder` when the route to a destination is unclear or spans multiple sessions. It creates one map at `.scratch/<effort>/map.md` and child decision tickets under `.scratch/<effort>/issues/`. A map is planning, not an implementation queue. Resolve one ticket per session unless the skill explicitly permits parallel research.

## Matt Pocock-style ticket flow

Use `/setup-matt-pocock-skills` to inspect or change the tracker configuration. Use `/to-spec` to capture a settled conversation as `.scratch/<feature>/spec.md`, then `/to-tickets` to propose vertical slices. `/to-tickets` must confirm granularity and blocking edges before publishing tickets. Use `/triage` when ticket state needs role-based movement.

## Supporting skills

- `/grill-with-docs` and `/domain-modeling`: resolve domain language and decisions into the glossary and ADRs.
- `/research`: capture source-backed external findings without mixing them with implementation tickets.
- `/prototype`: create a cheap artifact when behavior or presentation is still uncertain.
- `/tdd`: use red-green-refactor when a deterministic behavior has a meaningful test.
- `/implement` or `/implement-spec`: execute an approved specification, preserving its acceptance criteria.
- `/code-review`: review standards and spec conformance separately.
- `/project-memory`: keep durable project decisions in Engram without storing secrets.
- `/gentle-ai` and `/gentle-ai-work-unit-commits`: keep scope, checks, and reviewable slices explicit.

The precedence is: current user request, repository instructions, the selected skill, then defaults. No skill may publish, push, or expose credentials without explicit authorization.
