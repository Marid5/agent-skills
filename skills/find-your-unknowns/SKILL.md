---
name: find-your-unknowns
description: Find what you have not told your coding agent before it guesses for you. A checklist for before, during and after an agent task — blind spot pass, prototypes, interview, references, implementation plan, implementation notes, explainer, quiz. Use when you start work in unfamiliar code, before a long or risky agent task, when an agent result came back wrong, or before you merge a large change the agent made.
---

# Find your unknowns

An agent works from what you give it: the prompt, the skills, the context. That is the map. The work happens in the codebase and in the real world. That is the territory. Wherever the map is empty, the agent guesses what you want. The bigger the task, the more empty places it meets.

These empty places are **unknowns**. This skill is a checklist that helps the user and the agent find them before they get expensive to fix.

Based on Anthropic's article "A field guide to Claude Fable: Finding your unknowns" by Thariq Shihipar: https://claude.com/blog/a-field-guide-to-claude-fable-finding-your-unknowns

## Four kinds of unknowns

| Kind | What it is | Step that finds it |
|---|---|---|
| Known knowns | What the user already wrote in the prompt | — |
| Known unknowns | What the user has not decided yet and knows it | Interview (B3) |
| Unknown knowns | So obvious to the user that they never write it down, but they recognize it when they see it | Prototypes (B2), References (B4) |
| Unknown unknowns | What the user has not thought about at all | Blind spot pass (B1) |

## Step 0. Ask for the starting point

Before any other step, ask the user in one message:
- How well do you know this part of the code or this domain?
- Where are you in your thinking: idea, rough plan, firm decision?

Use the answer to pick the steps below. Do not run the whole checklist for a small, well-defined task.

| Situation | Steps |
|---|---|
| New part of the codebase or a new domain | B1, then B3 |
| The user cares how it looks or feels but cannot describe it | B2 |
| The user can point to an example of the wanted behavior | B4 |
| A long task (many files, hours of agent work) | B3, B5, D1, A2 |
| The result came back wrong | R1 |

## Before the work

**B1. Blind spot pass** — for unknown unknowns.
Read the relevant code, its history and its docs. Then tell the user, in plain words:
- what they probably do not know about this area;
- earlier decisions and past work that matter here;
- the usual traps;
- what "good" looks like here;
- the questions they should answer before the work starts.
End with a better version of their task prompt.

**B2. Prototypes** — for unknown knowns.
Make cheap throwaway mockups before any real implementation: for example, one HTML file with 3–4 radically different directions, fake data, no backend and no changes to the app. Ask the user to react. Their reactions are the criteria they could not write down.

**B3. Interview** — for known unknowns.
Ask one question at a time. Ask first the questions whose answers change the architecture or the data model. Stop when the remaining answers would not change the plan.
Alternative for many small decisions: put all questions on one page as yes/no questions, with a recommended answer and a mockup of the result for "yes" and for "no". The user answers all of them in one pass.

**B4. References.**
When the user cannot describe what they want, ask for a reference. The best reference is source code (a library, a component, another repo, even in another language), not a screenshot or docs. Read it and copy the behavior, not the code style.

**B5. Implementation plan.**
Write the plan so that the decisions the user is most likely to change come first: data model changes, new interfaces and types, everything a user of the product sees. Put the mechanical refactoring at the end.

## During the work

**D1. Implementation notes.**
Start the work in a fresh session with the plan, the prototype and the answers from B1–B5. Keep a file `implementation-notes.md` next to the work. When an edge case forces a change from the plan, take the conservative option, log it under `## Deviations` (what, why, what you chose instead) and continue. Do not stop to ask unless the change breaks a decision the user made in B3 or B5.

## After the work

**A1. Explainer.**
For reviewers who start with the same unknowns the user had: package the prototype, the plan and the implementation notes into one short document. Lead with what changed for the user of the product and how it was checked.

**A2. Quiz before merge.**
Write a short report on the change: context, what was done, why, what can break. End it with a quiz on the change. Recommend that the user merges only after a perfect score.

## When the result is wrong

**R1. Back to the map.**
Do not start by blaming the model or by rerunning the same prompt. Find which kind of unknown was missing, using the table above. Add the missing answer to the prompt, the plan or the notes, and only then run the task again.

## Output rules

- Plain words, short sentences; define any term in the sentence where it first appears.
- One step per message when the step needs the user's input (B2, B3).
- Never invent the user's preferences. A gap stays a question until the user answers it.
