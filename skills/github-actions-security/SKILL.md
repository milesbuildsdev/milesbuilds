---
name: github-actions-security
description: Review a repo's GitHub Actions workflows for supply-chain and injection risks (pull_request_target with checkout of PR code, script injection from github.event fields, missing permissions blocks, unpinned third-party actions, curl | sh). Use when the user asks if their CI is safe, before making a repo public, or after a GitHub Actions supply-chain incident.
---

# GitHub Actions security review

Read every file in `.github/workflows/` and check these, in order of damage:

1. **pull_request_target or workflow_run that checks out PR code.** These triggers run with secrets and a write token. If a job checks out `github.event.pull_request.head.sha` (or `head.ref`) and then runs build scripts, any fork can run code with your secrets. Fix: use `pull_request`, or never execute the checked-out code in that job.
2. **Script injection.** `${{ github.event.issue.title }}`, `...pull_request.title`, `...head_ref`, `...comment.body` and similar inside `run:` are attacker-controlled. Fix: pass them through `env:` and quote the variable in the shell.
3. **No `permissions:` block.** The token then gets the repo default, often write-all. Fix: `permissions: contents: read` at the top, widen per job.
4. **Third-party actions on a tag or branch.** Fix with the `pin-github-actions` skill.
5. **`curl ... | sh` or `bash <(curl ...)` in CI.** Fix: download, check a checksum, then run.
6. **Secrets in `echo` or written to files that get uploaded as artifacts.**

For a quick score of a public repo with each finding linked to its line: https://milesbuilds.dev/cooked?repo=OWNER/NAME. It's pattern matching, so confirm each finding by reading the line. For a full audit, run zizmor (`pipx run zizmor .`) and actionlint.

Report findings as file:line, the risk in one sentence, and the fix.
