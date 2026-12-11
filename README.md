# agent-skills

Skills for coding agents (Claude Code, Codex, Cursor and others), taken from real cases in my own setup. Each skill is one `SKILL.md` file: plain instructions an agent reads and follows.

## Skills

| Skill | What it does |
|---|---|
| [docker-disk-hygiene](skills/docker-disk-hygiene/SKILL.md) | Finds what takes Docker's disk space, cleans it up with your approval (never touching volumes), and sets limits so it doesn't pile up again |
| [find-your-unknowns](skills/find-your-unknowns/SKILL.md) | Finds what you haven't told your agent before it guesses: a checklist for before, during and after a task (blind spot pass, prototypes, interview, references, plan, implementation notes, quiz) |
| [security-risk-review](skills/security-risk-review/SKILL.md) | A security review for apps and servers built with a coding agent: checks SSH, open ports, secrets, login, file serving, dependencies and backups read-only, then gives a risk register with severity, evidence and fixes, explains the serious risks in plain words, and changes nothing until you choose |

## How to use

**Any agent:** give it the link to the skill file and ask it to follow it, for example:

> Read https://github.com/Marid5/agent-skills/blob/main/skills/docker-disk-hygiene/SKILL.md and check my Docker disk usage.

**Claude Code:** copy the skill folder into `~/.claude/skills/` (all projects) or `.claude/skills/` (one project). Claude picks it up when the task matches the skill's description.

```bash
git clone https://github.com/Marid5/agent-skills.git
cp -r agent-skills/skills/docker-disk-hygiene ~/.claude/skills/
```

## License

MIT
