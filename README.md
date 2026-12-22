# agent-skills

Skills for coding agents (Claude Code, Codex, Cursor and others), taken from real cases in my own setup. Each skill is one `SKILL.md` file: plain instructions an agent reads and follows.

## Skills

| Skill | The problem it solves | The story behind it |
|---|---|---|
| [bpmn-process-check](skills/bpmn-process-check/SKILL.md) | A list of steps shows the happy path, and the gaps hide in the branches. The skill maps a process in BPMN 2.0 so every branch ends in a named end event, checks every step against production code, records each gap in your backlog and board, and runs a script that catches dead ends and layout errors. | Post coming soon |
| [docker-disk-hygiene](skills/docker-disk-hygiene/SKILL.md) | Docker quietly fills the disk with build cache and old images from agent sandboxes. The skill finds what takes the space, cleans it up with your approval (never touching volumes) and sets limits so it doesn't pile up again. | [This time Docker ate 50 GB](https://lnkd.in/p/dAbAQKPu) |
| [find-your-unknowns](skills/find-your-unknowns/SKILL.md) | An agent guesses wherever your prompt is silent. The skill is a checklist for before, during and after a task (blind spot pass, prototypes, interview, references, plan, implementation notes, quiz) that finds those gaps before they get expensive. | [Finding your unknowns](https://lnkd.in/p/dqkfPbM6) |
| [fit-check-before-buying](skills/fit-check-before-buying/SKILL.md) | A shopping agent checks the size and misses the property nobody mentioned, so the payment goes through and the item doesn't fit. The skill lists everything that must match for that type of product, compares it with the product page and a second source, marks what it didn't check, and stops before payment while a critical row is open. | [My agent bought the wrong stuff](https://lnkd.in/p/dHHcdSxE) |
| [security-risk-review](skills/security-risk-review/SKILL.md) | Apps built with a coding agent usually work, and nobody asked what a stranger can see or do. The skill checks SSH, open ports, secrets, login, file serving, dependencies and backups read-only, gives a risk register with severity, evidence and fixes, and changes nothing until you choose. | [Bots knocked on my server 35,000 times](https://lnkd.in/p/dbGC_E4a) |

## How to use

**Install with one command.** The open-source [skills CLI](https://github.com/vercel-labs/skills) puts the skills into Claude Code, Codex, Cursor and other agents. It needs Node.js 22.20 or later.

```bash
npx skills add Marid5/agent-skills                                   # choose skills and agents
npx skills add Marid5/agent-skills --skill security-risk-review -g   # one skill, for all your projects
```

**Try a skill without installing.** Give your agent the link to the skill file and ask it to follow it:

> Read https://github.com/Marid5/agent-skills/blob/main/skills/security-risk-review/SKILL.md and review my server.

**Copy by hand.** Put the skill folder into your agent's skills folder:

| Agent | All projects | One project |
|---|---|---|
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |
| Codex | `~/.agents/skills/` | `.agents/skills/` |

```bash
git clone https://github.com/Marid5/agent-skills.git
cp -r agent-skills/skills/security-risk-review ~/.claude/skills/
```

The agent uses a skill when your task matches the skill's description. Start a new session after you install one.

## License

MIT
