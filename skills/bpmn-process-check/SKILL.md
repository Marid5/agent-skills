---
name: bpmn-process-check
description: Use when asked to draw a flowchart or a BPMN diagram of a process or product flow, to check every scenario and its end event, to find gaps or dead ends in a flow, to check a process diagram against production code, or to find production gaps the backlog does not cover; also after a release or a feature flag change that touches a process that already has a diagram. Builds the process in BPMN 2.0 as one HTML page, checks the status of every step against production code, records each gap in the backlog and on the board, checks that every outcome of a step in the code has a branch, and runs a script that catches dead ends, one-exit gateways, incomplete end events and overlapping labels. Does not change product code.
---

# BPMN Process Check

## Overview

A list of steps shows the happy path. The gaps live in the branches: the user closed the window, came back on another day, opened the app on another device. A diagram in which every branch must end in a named end event forces you to finish each branch. Checking every step against production code then shows where production ends worse than the diagram says.

**Core principle:** every scenario runs from a start event to a named end event, and a line of production code proves the status of every step, not the spec, the backlog or memory. A branch that ends worse in production than the goal is a gap, and it goes into the backlog, onto the board and onto the diagram at the same time.

Files of this skill:
- `template/bpmn-template.html` — the page: diagrams drawn in SVG from data, a scenario picker that highlights the path, a table of scenarios and their end events. No dependencies.
- `scripts/check-bpmn.js` — the check: structure, scenarios, highlight, layout, phone width and dark theme. Needs Node.js and Playwright (the node or the python package).

## Quick prompt (if you only paste one thing)

> Map this process in BPMN 2.0 and check it against production. First find out what runs in production: version, commit, feature flags and who has them. One lane per way of entry; every branch ends in its own named end event, and that event names every dimension of the outcome; every gateway is one question with labelled exits. For each step, list its outcomes from the code (each button, refusal, close): each one needs a branch. Give each task a status from production code (file:line): live, wip, todo or gap. Ask each node the eight gap questions: time window, single entry point, platform, event detection, exhausted limit, interruption, flag and audience, missing entry. Do not change product code. Report new gaps, gaps already in the backlog and places where the diagram is out of date as three separate lists, plus what you did not check. Wait for my yes before you write to the backlog and the board.

## When to use

Use it for:
- "draw a flowchart / BPMN of the process", "a target diagram to check scenarios against";
- "check the scenarios and their end events", "find gaps / dead ends in the flow";
- "check the diagram against production", "are there gaps in production that the backlog does not cover";
- after a release or a flag change, if the process already has a diagram (Step 3).

Do not use it for:
- a linear process with no branches: a numbered list is enough;
- reviewing a spec before coding or accepting finished work: those are different checks;
- a story map, a funnel or a service architecture: those are other kinds of diagrams.

Inputs:
1. The source of the process: what the user says, the spec, the backlog, the board.
2. Production code, read only. **First find out what runs in production:** version, commit, flag state. A flag's default in code is not its state in production. Check the project's agent instructions (`CLAUDE.md`, `AGENTS.md`), the deploy config and the release log.
3. The project's backlog and story map or board, to tell a new gap from one already recorded.

Two modes. **Build:** Step 1, then Steps 2 and 4. **Check an existing diagram:** Steps 3, 2 and 4. Both end with the report (Step 5).

## Five hard rules

1. **Every scenario runs from a start event to an end event.** Name the end event as a state of the world, not as an action, and name **every dimension of the outcome**: "Icon: no, channel: bot", not "Reachable: bot". A bad outcome is an end event too: draw it, do not hide it.
2. **Check against the code in both directions.** From the diagram to the code: a line of production code (file:line) proves a step's status, not the spec, the backlog, the changelog or memory; no line, no status: write "not checked". From the code to the diagram: every outcome of a step in the code (a button, a refusal, a close) has its own branch. The first direction catches a wrong node, the second catches a branch nobody drew.
3. **A gap is three records at once:** a backlog entry, a card on the board, and a node with status `gap` and the card number on the diagram. Do not put a gap on the diagram without a card.
4. **Do not change product code.** The result is the diagram, the backlog, the board and the report.
5. **The script does not replace your eyes, and your eyes do not replace the script.** In the original case, a visual review of the screenshots missed six overlapping labels; the script found them. The script cannot see a branch that is wrong in meaning, or a branch that is not on the diagram: "0 errors" means "what is drawn is sound", not "everything is drawn".

## Notation: the minimum of BPMN 2.0 for a product flow

| Element | Drawn as | Rule |
|---|---|---|
| Start event | thin circle | One per lane. The label says what happened: "Opened the link", "Timer 19:00, plan not done" |
| End event | thick circle | Each branch has its own. The label is the final state: the value of every dimension in `dims` (Step 1), including one this lane never asked about. Do not merge two different outcomes into one event |
| Task | rectangle | One step by the system or the user. One arrow out; a branch goes only through a gateway. One arrow does not mean one outcome: if the user chooses on this step ("Later", "Not now", closing it) or the step can fail, a gateway with the outcomes from the code comes right after the task. Draw the same step the same way in every lane. If the step is a screen, call it what the screen says: "Screen 'Today's plan is done'", not "Lesson summary" and not a step code from the spec |
| XOR gateway | diamond with "×" | The condition is a question ("Bot can write?"). At least two exits, each labelled ("yes" / "no" or a value). A gateway with one exit, or with "yes / no" on one arrow, is not a gateway: remove it or split the branches. One gateway asks one question about one dimension: "Icon and push?" hides the outcome "icon yes, push no", so use two gateways in a row. **When a person chooses, the question names their action and the button on the screen:** "Pressed 'Next'?", not "Closed on the summary?". When the system checks, it names a state: "Bot connected?" |
| Lane | horizontal band | By way of entry (mobile app, bot link, website) **or** by participant (user, server). Do not mix the two on one diagram |

When you need more:
- **Timer:** time starts the process, not a person. Use a start event labelled "Timer …". A wait in the middle ("after 7 days") is its own task "Wait 7 days", and the next visit is a new scenario.
- **Error on a step** (send failed, payment declined): a gateway right after the task, "Delivered?". Draw a BPMN boundary event only if your tool supports it; the meaning is the same.
- **Parallel gateway "+":** only if two actions really happen at once and both are required. If you send "to the bot and by email", first ask whether that is the goal or a duplicate.
- **Hand-off to another process:** an end event "… → next-visit process" and a separate diagram that starts there. The end events of the first diagram are the input of the second: its first gateway asks about the same dimensions, and the end event label is enough to answer it. If it is not, the label misses a dimension or the gateway asks the wrong question.
- **Size:** one diagram answers one question. Split it at more than about 25 nodes per lane or more than 9 columns: a wider diagram is squeezed to the screen and its labels drop below 9 px (`text-small`). If several lanes share the same tail, move the tail to its own diagram and end the lanes with a hand-off: fewer columns, and the step is drawn once.

Do not:
- draw an arrow "back" instead of an end event: a retry is a new visit on another diagram;
- leave a task without a status, or a gateway whose check is not in production without a status (Step 1);
- name an end event "End", "Exit" or "Done": that is not a state;
- write labels longer than the box: a task up to 3 lines of 16 characters, a gateway question up to 2 lines of 13 characters (if the button does not fit, shorten it and put the full text in the caption), a branch label up to 12 characters. Put long explanations in the caption under the diagram.

## Step 1: Build the diagram

Start from `template/bpmn-template.html`. Copy it into your project (for example `docs/<process>-bpmn.html`) and change only the header and the model. One page, diagrams drawn in SVG from data, no dependencies. The styling is neutral; to restyle it, change the colour variables in `:root`.

**Data model:**

```
D  = { <diagram>: { title, note, caption, lanes:[…], rowsBy:[rows in each lane], cols,
                    dims:['Icon','Channel'],
                    n:[[id, type, lane, column, row, 'label', status], …],
                    e:[[from, to, 'branch label'], …] } }
SC = [ { d:<diagram>, id, t:'name', do:'what the user does',
         end:'end event label', p:[node ids in order], c:'card' } ]
```

`dims` lists the dimensions of the outcome. The script requires "<dimension>:" in the label of every end event for each of them. If the outcome has one dimension, use `dims:[]`. Without the field the script prints a `no-dims` warning.

**Node statuses:**

| Status | Looks like | Means |
|---|---|---|
| `live` | solid border | works in production for the whole audience; you have file:line |
| `wip` | blue border | in progress: on a branch, or behind a flag that not everyone has |
| `todo` | grey dashed | in the backlog, not in the code |
| `gap` | red dashed | **gap: in production this branch ends worse than the goal**; the label carries the card number |

A card number is 1–5 capital Latin letters, an optional hyphen and digits: `C-12`, `T42`, `PROJ-123`. The script looks for that pattern in the label of every `gap` node and in the `c` field of every scenario that goes through one.

**Order:**
1. List the ways of entry and the participants: they become lanes. Ask yourself which entry nobody named. (In the original case, entry through the bot from an ad link had no lane.) At the same time write down the dimensions of the outcome as `dims`: what the process changes for the user and what the next process will read. Test for independence: can one be "yes" while the other is "no"? Then they are two dimensions.
2. For each lane, walk from the start: step, question, branches. Where the user chooses, take the outcomes from the code: as many branches as there are buttons and ways to close the step. Take the texts of screens and buttons from the code too (the translation files), word for word; if a button depends on the platform or the state, say so in the caption. Finish each branch with an end event before you move on.
3. At every step, ask the interruption questions from the lens in Step 2. That is how branches the spec does not mention appear.
4. Write the scenarios: each path from a start to an end event is one entry in `SC`. Every edge must be in at least one scenario.
5. Set the statuses from the code (Step 2). A gateway needs a status if the check itself is not in production.
6. **A scenario's readiness is the furthest status on its path:** `live < wip < todo < gap`. One step in the backlog makes the whole scenario "backlog"; one gap makes it "gap → card". The page computes this; do not write it by hand.
7. Header: a heading that states the conclusion, the production version, the date of the check, the commit, the flags, the source, a link to the backlog. Put the same in `<meta name="bpmn:verified" content="version · date · commit">`.
8. Run Step 4.

## Step 2: Check the process against the code (the main part)

Goal: for every node and every branch, know what production does, and find the branches that end worse in production than on the diagram.

### 2.1 Pin production

Version, commit, flags and their audience. Write them into your working notes. A check against a development branch is not a check.

### 2.2 Node table

One row for each task and each gateway:

| Node | What the diagram claims | Where in the code (file:line) | Full condition for the step | Outcomes of the step in the code | Status |
|---|---|---|---|---|---|

"Full condition" means every condition under which the step happens: flag, platform, day, counters, where it is called from. Read the whole function and every caller, on the server **and** on the client. In the original case, the server half of a step was shared, but the client half ran only on iPhone.

"Outcomes of the step in the code" means every way the step can end: each button, each value it returns, closing it, a refused system dialog, the step not being shown at all. If there is more than one outcome and no gateway after the task, the diagram is wrong, even if the node is honestly `live`.

### 2.3 The lens: eight classes of gaps

Ask every node all eight questions. The answer is a line of code or "does not apply, because …".

| # | Class | Question | Where to look in the code | Example from the case |
|---|---|---|---|---|
| 1 | Time window | Does the step show only "today" or on the day of the event? What happens tomorrow? | date comparisons, "today", TTL | Onboarding steps showed only if the first answer was today; a user who came back the next day got none |
| 2 | Single entry point | Does only one button lead to the step? What if nobody presses it? | every place the step opens from | A step opened only from "Next" on the lesson summary; a user who swiped the app away never saw it |
| 3 | Platform, device | Is it the same on iPhone, Android, desktop, in-app browser and website? | platform checks on the client | The second offer to add a home screen icon showed only on iPhone |
| 4 | Event detection | How does the system learn that this happened? At once, or from a side effect? | where the flag is written; whether the event is listened to | A blocked bot was detected only when a send failed; that evening's reminder was lost |
| 5 | Exhausted limit | What happens after N refusals or N views? "Never again" is a dead end | counters, `>=`, "do not show" | After two refusals the bot was never offered again |
| 6 | Interruption | Closed it, left halfway, came back another day, changed device, blocked, cleared data | where "reached this step" is stored: server or client | Closed the app on the lesson summary; dropped the lesson and came back later |
| 7 | Flag and audience | Who has the step on in production? What do the others see? What about users who passed this point before the release? | flags, audiences, "covered since" dates | The diagram said "behind a flag", but the flag was already on for everyone |
| 8 | Missing entry | Is there a way into the process that is not among the lanes? | links, ads, deep links, entry points | Entry through the bot from a `?start=` link had no lane |

Keep the lens at 10 questions or fewer: a new finding refines an existing class. The lens looks for gaps in production. Errors in the diagram itself (a lost outcome, an incomplete end event) are caught by the outcomes column and by 2.4.

### 2.4 Walk every scenario

Follow the nodes of the path in order. At every gateway, find the condition in the code and make sure both branches exist and lead where the diagram says. At every task, compare the number of branches with the outcomes column. At the end event, ask for each dimension in `dims`: what is its value on this path, and how do we know? If the answer is "it depends", a gateway is missing before the event. If the scenario matches, its statuses are confirmed. If not, it is one of three cases:

| What you found | What to do |
|---|---|
| Production does more than the diagram, or does it differently | The diagram is out of date: fix the status, the label, the branch (Step 3) |
| In production the branch ends worse than the goal, and the backlog does not have it | **New gap:** a backlog entry (gap · where in the code · what the user is left with now · what to do · card), a card on the board, and on the diagram a `gap` node with the card number, its own end event and a scenario with `c` |
| The same, but a card already exists | A `gap` or `todo` node that points to the existing card; do not open a new one |

Before you record a gap, check that it really is not in the backlog (search by words and look at neighbouring cards) and that it really is in production, not only on a branch.

### 2.5 Record

Write to your backlog and your story map or board in the project's own formats, with the date, the production version and the commit. In the backlog, add a separate "already covered" paragraph, so the next check does not reopen the same questions. Write to the backlog and the board only after the user says yes, unless they asked for it up front.

## Step 3: Keep it fresh

A diagram goes stale within a day. In the original case, one day after a release some steps were still marked "rolling out", a reminder email was marked "behind a flag", and a whole second diagram was marked "backlog", although all of it already ran in production.

- Check the statuses **after every release and every flag change** that touches the process, and before any decision based on the diagram.
- Keep the production version, date and commit in the header and in `meta bpmn:verified`. With `--prod <version>` the script fails if the version does not match.
- A freshness check is Step 2 again for the changed files (`git diff <commit from the header>..<production> --stat`), not a new number in the header.
- Update everything that repeats the diagram (backlog, board, shared page) in the same pass.

## Step 4: Mechanical checks

```bash
npm i -D playwright && npx playwright install chromium     # once, if Playwright is not installed
node scripts/check-bpmn.js <page.html> --out <screenshot folder> --prod <production version>
```

The python package works too (`pip install playwright`): the script looks for the node package, then for the path in `PLAYWRIGHT_PACKAGE`, then for the package inside python-playwright. If Chromium does not start in a sandbox, the script retries with `--single-process`. If it finds nothing, it exits with code 2: install Playwright, do not skip the check.

The script does not change the page. Exit code 0 means no errors, 1 means errors, 2 means the page does not follow the contract or did not open.

| What it checks | Error code |
|---|---|
| From every node there is a way to an end event; no dead ends | `dead-end`, `no-way-to-end` |
| No unreachable nodes; nothing enters a start event, nothing leaves an end event | `unreachable`, `start-in`, `end-out` |
| An XOR has at least two exits, each labelled, labels differ; a task has one exit | `xor-one-exit`, `xor-no-label`, `xor-same-label`, `task-branch` |
| Every task has a status; every gap has a card number; every scenario through a gap has a card | `no-status`, `gap-card`, `sc-gap-card` |
| A scenario runs from a start to an end event along existing edges; its `end` matches the event label | `sc-start`, `sc-end`, `sc-edge`, `sc-end-name` |
| Every node is in a scenario; a branch without a scenario is a warning | `uncovered-node`, `uncovered-edge` |
| Picking a scenario highlights as many nodes as the path has and one edge fewer; a second click clears it | `ui-highlight`, `ui-toggle` |
| Readiness in the table equals the furthest status on the path | `ui-readiness` |
| Labels do not overlap each other, another node or a lane header; text stays inside its box; no node sits on another branch's line | `text-overlap`, `text-on-shape`, `text-on-lane-head`, `text-out`, `node-on-edge` |
| No JS errors; no horizontal page scroll at 390 px; the dark theme is dark, contrast ≥ 4.5 | `js-error`, `scroll-390`, `dark-theme`, `dark-contrast` |
| The production version in the header matches `--prod` | `stale` |
| The same step (tasks with one label on one diagram) is drawn the same way: if one copy leads to a gateway and another goes straight to an end event, that is an error; straight to a task, a warning | `twin-no-gateway` |
| Every end event names every dimension in `dims`; no `dims` is a warning | `end-dims`, `no-dims` |
| At a window width of 1300 px every end event is visible without sideways scrolling; node labels are at least 9 px (smaller is a warning) | `end-offscreen`, `text-small` |

What the script does not check: whether a step has an outcome that no copy of the step shows, whether `dims` lists the right dimensions, whether a gateway merges two questions. That is Step 2.2 and 2.4.

After the script, **open every screenshot and look at it**: can you read each label, is it clear where each arrow goes, have lines merged, is the diagram right in meaning. After any edit, run the script and look at the screenshots again.

`--allow <code>:<id>,…` accepts a known deviation: it is printed on its own "accepted" line and goes into the report. Do not hide an error: fix it or name it.

## Step 5: Report

Short, in the user's language, without function names in the main text (those go into the backlog).

```
Checked: <process>, production <version> (<date>, flags: …). Scenarios <N>: live <a>, in progress <b>, backlog <c>, gap <d>.

Gaps in production that the backlog does not have:
| # | What happens to the user | What they are left with now | What to do |
(most serious first; each with its class from the lens)

Already in the backlog: <gap → card>, …

Where the diagram is behind production or was incomplete: <what it said → what is true; which outcome was missing>

Script warnings: <code → what it means for the reader>

What I did not check: <and why: needs a phone, production data, a third-party service>

Needed from you: <write to the backlog and the board? open questions for each gap>
```

Keep the first three lists apart: "new gap", "already in the backlog" and "diagram out of date" need different actions. The "did not check" list is required. After the user says yes: backlog, board, diagram, Step 4 again; in the reply, say what went where.

## Self-check before you hand over

- [ ] Production version, commit and flags are in the header and in `meta bpmn:verified`.
- [ ] Every task and every gateway has a line of code or "not checked".
- [ ] The outcomes of every task are listed from the code; more than one outcome means a gateway after the task.
- [ ] The questions make sense to someone who does not know the project: a person's choice is named by the button on the screen, a system check by a state; there are no step codes from the spec on the diagram (the mapping is in the caption).
- [ ] The dimensions of the outcome are in `dims`; every end event names all of them; its label answers the first gateway of the next diagram.
- [ ] All eight lens questions were asked of every node.
- [ ] Every gap has a backlog entry, a card on the board, a `gap` node with the card and a scenario.
- [ ] The Step 4 script reports 0 errors; warnings and accepted deviations are named in the report.
- [ ] The screenshots of every diagram and of the phone in dark theme were looked at after the last edit.
- [ ] The backlog, the board and any shared page state the same number of scenarios and the same version as the diagram.
- [ ] Product code is unchanged.

## The case behind this skill

The onboarding contact flow of a language-learning app: how a new learner ends up reachable by push, email or a bot. A BPMN map of 3 diagrams, checked branch by branch against production code, found 4 dead ends that were not in the backlog: a step reachable only through one button, a re-offer shown only on iPhone, a step shown only on the same day, and a blocked bot detected only when a send failed. The map went stale within a day of the release. Then the script found 12 layout and notation errors that a visual review of the screenshots had missed: a gateway with one exit, an unlabelled gateway exit, labels under neighbouring boxes and on lane headers. The lesson: run the script from the first version of a diagram, not after.

**The second pass: the diagram was wrong, not production.** The same day the diagram passed the script with 0 errors and the check against the code. Then the product owner looked at the first scenario and asked: "What if the user does not add the icon?" The icon step had a "Later" button in the code, but on the diagram one arrow led from it to "Reachable: bot". The end event named only the channel, although the outcome had two independent dimensions: the icon and the channel. After the fix there were 34 scenarios instead of 25, and no new gaps in production.

Why everything missed it: the check ran in one direction, from each node to a line of code. That proves that what is drawn is right. It cannot show what nobody drew. The updated script finds this error on the old diagram, but only because another copy of the same step had a gateway. A step drawn once, without a gateway, is caught only by the outcomes column.

## Common mistakes

| Mistake | Rule that fixes it |
|---|---|
| Text spills out of boxes and onto neighbours | Label length limits; the script checks the geometry |
| An end event sits on another branch's line | Each end event gets its own row; `node-on-edge` |
| Scenario readiness comes out wrong | A gateway whose check is not in production gets a status; the page computes readiness |
| Statuses set from the spec or the changelog | A status comes only from a line of production code |
| No way to mark "works worse than planned" | The fourth status `gap`, always with a card |
| A diagram without a production version | Version, date and commit in the header; `--prod` |
| A visual review as the only check | The script and your eyes, both |
| An arrow back to an earlier step | A retry is a new visit: end the branch, start a new scenario |
| A step with a "Later" button has one arrow out | List the outcomes from the code; a gateway after the task; `twin-no-gateway` |
| The end event names one state out of two | Declare `dims` before you draw; `end-dims` |
| A question the reader cannot match to a screen ("Closed on the summary?", "Agreed?") | Name the button ("Pressed 'Next'?") or the state ("Bot connected?"). In the original case the rewrite also exposed an error: "Agreed?" had merged two different buttons |
| A gateway asks two things at once ("Icon and push?") | One gateway, one question about one dimension |
