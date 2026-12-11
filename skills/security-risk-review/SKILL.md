---
name: security-risk-review
description: Use before the first deploy of an app or bot built with a coding agent, after adding login, file upload, an admin page, a database or a new port, when setting up a new VPS, once a month for a running server, or when asked for a security review, a security audit, "is my server safe", "check my app for holes". Produces a risk register with severity, evidence and a mitigation plan, explains the serious risks in plain words for non-technical users, and changes nothing until the user picks the fixes.
---

# Security Risk Review

## Overview

Apps built with a coding agent usually work, and usually nobody asked the agent "what can a stranger see or do here". The agent builds what it is asked for. A server with open SSH gets password-guessing bots within days of going online, whether anyone knows about it or not, and a container port published on the wrong address bypasses the reverse proxy and the firewall.

**Core principle:** look first, change nothing. Write every risk down with its evidence and a fix. The user picks what to fix. Fix one thing at a time, with a test or a rollback, and check it from the outside.

## Quick prompt (if you only paste one thing)

> Do a security review of this project and the server it runs on. Read only: change nothing, do not read real user data or the values of secrets. For each area below, tell me what you checked and what you found: server access (SSH), open ports, secrets, login and sessions, file serving, admin pages, dependencies, logs and backups. Give me a risk register: severity, evidence, what an attacker gets, how to fix, how hard it is. Then wait for me to choose what to fix.

## Step 0: Rules of engagement

1. **Read only** until the user approves a fix. No config edits, no restarts, no package installs.
2. **Prove with harmless files.** To show that a file leak works, fetch a harmless file (`VERSION`, `README.md`), never the database, `.env` or `/proc/*/environ`.
3. **Do not print secret values.** Report "token found in `config.py`, line 12", not the token. Redact IP addresses and key names in anything the user may share.
4. **Do not attack third parties.** Scan only the user's own hosts and domains.
5. If something looks already exploited (unknown users, unknown keys, strange processes), stop the review and tell the user at once.

## Step 1: Inventory

Find out what exists before judging it.

- Code: languages, frameworks, entry points, which routes need login, where files are served from.
- Deploy: Dockerfile, compose files, reverse proxy config (Caddy, nginx), deploy scripts, CI.
- Server: OS version, what listens on which address, who can log in.

```bash
# On the server
ss -tlnp                                              # what listens, and on which address
docker ps --format '{{.Names}}\t{{.Ports}}'           # published container ports
grep -rE '^\s*-\s*"?[0-9]+:[0-9]+' docker-compose*.y*ml compose*.y*ml 2>/dev/null   # ports without a bind address
```

`0.0.0.0` and `[::]` mean "every interface, including the public one".

## Step 2: Check each area

### A. Server access (SSH)

```bash
sshd -T | grep -Ei '^(passwordauthentication|permitrootlogin|kbdinteractiveauthentication|pubkeyauthentication)'
lastb | wc -l                                         # failed logins in the log
lastb | awk '{print $1}' | sort | uniq -c | sort -rn | head    # which usernames bots try
grep 'Accepted' /var/log/auth.log | grep -oE 'Accepted \S+ for \S+|SHA256:\S+' | paste - - | sort | uniq -c   # who logged in, how, with which key; no auth.log: journalctl -u ssh
ssh-keygen -lf ~/.ssh/authorized_keys                 # map fingerprints in "Accepted" lines to keys
systemctl is-active fail2ban
```

| Finding | Severity |
|---|---|
| `passwordauthentication yes` and a user with a password | High (Critical if the password is weak or reused) |
| `permitrootlogin yes` | High |
| Successful logins by password you cannot explain | Critical, stop and report |
| Thousands of failed logins, all real logins by key | Info: background noise, harmless while passwords are off |
| No fail2ban or rate limit on SSH | Low if passwords are off, Medium if not |

Logins from cloud provider addresses (Azure, AWS, Google) are not automatically an attack. CI runners that deploy your code come from there. Match the key fingerprint in the `Accepted` line to a key you know.

`sshd` uses the first value it reads, and files in `/etc/ssh/sshd_config.d/` are read in name order. A cloud image often ships `50-cloud-init.conf` with `PasswordAuthentication yes`, so a fix in a file named `99-…` does nothing. Always check with `sshd -T`, not by reading one file.

### B. Network exposure

| Finding | Severity |
|---|---|
| Database port (5432, 3306, 27017, 6379) reachable from the internet | Critical |
| App container published on `0.0.0.0` / `[::]` next to a reverse proxy: the app answers on plain HTTP and bypasses TLS and proxy rules | High |
| Admin page or login form on plain HTTP | High |
| Host firewall off | Medium |
| Firewall on, but Docker publishes ports past it | Medium: Docker writes its own iptables rules before `ufw`, so `ufw deny` does not cover container ports. Use the `DOCKER-USER` chain or bind to `127.0.0.1` |
| Debug mode on in production (Django `DEBUG`, Flask debugger, stack traces in responses) | High |

Check from **outside** the server, from another machine: `nc -zv <host> <port>` or `nmap -Pn <host>`. What `ss` shows on the server is not what the internet sees.

### C. Secrets

```bash
git log -p --all | grep -nEi '(api[_-]?key|secret|token|passwd|password)\s*[:=]' | head    # or gitleaks, if installed
ls -l .env*                                           # should not be world-readable (not 644)
```

| Finding | Severity |
|---|---|
| Secret committed to git (even if deleted later, it stays in history) | High; Critical for a public repo. Rotate it, deleting the line is not enough |
| Default admin password or token in code, app starts without a secret set | High |
| Tokens in logs (for example a bot token inside request URLs) | Medium |
| `.env` readable by every user | Medium |

### D. The app itself

| Check | How | Severity if failed |
|---|---|---|
| File serving and path traversal | Any route that turns a URL path into a file path. Try `curl -s --path-as-is 'https://<domain>/%2e%2e/<harmless file>'`, `/..%2f…`. The path must be resolved and checked to stay inside the static folder | Critical if the database or `.env` sits in a reachable folder |
| Every non-public route needs login | List routes, check each for an auth guard | Critical |
| One user can read another user's data by changing an id in the URL | Two test accounts, swap ids | High |
| Sessions and API tokens stored as plain text in the database | Read the schema, not the data | Medium: a leaked database becomes ready-made logins. Store a hash (sha256) and compare hashes |
| Passwords hashed with bcrypt or argon2 | Read the code | High if plain or fast hash |
| Rate limit on login and registration | Read the code; check it does not trust `X-Forwarded-For` from anyone but your proxy | Medium |
| Registration open by default | Read the config | Medium for a personal app |
| User input reaches SQL or a shell as a string | Search for string formatting into queries and `subprocess(..., shell=True)` | Critical |
| Upload and request size limits | Read the proxy and app config | Low to Medium |

Ask whether the project has **negative tests**: tests that try the attack and expect a refusal. Green tests that only check the happy path say nothing about security.

### E. Dependencies and updates

```bash
npm audit --omit=dev        # Node
pip-audit                   # Python, if installed
apt list --upgradable 2>/dev/null | grep -i security | wc -l    # Ubuntu/Debian server
```

Known critical CVE in a library that is reachable from the internet: High. Many pending OS security updates: Medium.

### F. Visibility and recovery

| Finding | Severity |
|---|---|
| No access log on the reverse proxy: after a leak you cannot tell if anyone used it | Medium |
| No backup, or a backup never restored once | Medium (High if the data matters) |
| Errors go only to the container log, which is wiped on redeploy | Low |
| Config lives only on the server, not in git: the next deploy undoes a manual fix | Medium |

## Step 3: The report

Give the user one table, sorted by severity, then two short lists.

| ID | Severity | Finding | Evidence | What an attacker gets | Fix | Effort | Decision |
|---|---|---|---|---|---|---|---|
| S1 | High | SSH accepts passwords | `sshd -T` → `passwordauthentication yes`; 35k failed logins in 4 days | Server access if one password is guessed | Keys only, `PasswordAuthentication no` in a file read first; rollback timer | 10 min | user |

Severity scale:

- **Critical:** a stranger gets data or code execution now, without a password.
- **High:** one guessed password, one leaked file or one missed patch away from that.
- **Medium:** makes an attack easier or hides it; not exploitable on its own.
- **Low / Info:** hygiene, noise, or worth knowing.

Then:

- **Checked, nothing found:** list each area, so the user sees what the review covered.
- **Not checked, and why:** no server access, no second test account, tool not installed. A review that does not say what it skipped looks more complete than it is.

Under the table, explain every Critical and High row in plain words, one or two sentences each, for a reader who does not code: what could happen, to whom, and what the fix changes. No commands, no jargon without a short definition. Ask the user at the start whether they want the plain-words version, and give it by default if they wrote the request in plain words.

Wait for the user to pick which rows to fix. If the user is not technical, recommend which rows to fix first and why, in the same plain words.

## Step 4: Fix, one row at a time

1. **App bug:** write the failing test first (the attack, expecting a refusal), see it fail, fix, see it pass. If the same code was copied into other projects, check them the same day.
2. **SSH or firewall change:** set an automatic rollback before the change, so a mistake cannot lock the user out:

   ```bash
   systemd-run --on-active=300 --unit=sshd-rollback /bin/sh -c 'rm -f /etc/ssh/sshd_config.d/00-no-password.conf; systemctl reload ssh'
   printf 'PasswordAuthentication no\nKbdInteractiveAuthentication no\n' > /etc/ssh/sshd_config.d/00-no-password.conf
   sshd -t && systemctl reload ssh
   ```

   Keep the current session open. From a **new** terminal, log in by key, and check that a password login fails: `ssh -o PubkeyAuthentication=no user@host` → `Permission denied (publickey)`. Only then cancel the rollback: `systemctl stop sshd-rollback.timer`. The service is `sshd` instead of `ssh` on some systems.
3. **Port exposure:** bind to `127.0.0.1:<port>:<port>` in compose, let only the reverse proxy listen on 80/443.
4. **Leaked secret:** rotate it at the provider, then remove it from the code. Ask the user before rewriting git history.
5. Move every manual server fix into the repo the same day.

## Step 5: Verify from outside

Re-run the checks from Step 2 for every fixed row, from a machine outside the server, and report before / after per row. A fix counts as done only when the outside check passes.

## Never

| Action | Why |
|---|---|
| Change sshd or the firewall without a rollback timer and a second session | One typo locks the user out of their own server |
| Read the database, `.env` or real user data to "prove" a hole | The proof becomes the leak; a harmless file proves the same |
| Print secret values in the report | The report gets pasted into chats and tickets |
| Fix before the user chose | Some risks are accepted on purpose; the user decides |
| Scan hosts the user does not own | That is an attack on someone else |
| Call the review complete without the "not checked" list | It hides the gaps |

## Common mistakes

| Assumption | Reality |
|---|---|
| "My server is small, nobody will find it" | Bots scan every public address; password guessing starts within days |
| "The reverse proxy protects the app" | A container port on `0.0.0.0` answers directly, past the proxy and its TLS |
| "`ufw` is on, so ports are closed" | Docker publishes ports past `ufw`; check from outside |
| "I put `PasswordAuthentication no` in the config" | An earlier file can still say `yes`; trust `sshd -T` |
| "Tests are green" | Without negative tests, nothing tried the attack |
| "I deleted the leaked key from the code" | It stays in git history; rotate it |
| "A login from Azure means I was hacked" | CI runners deploy from cloud addresses; check the key fingerprint |
