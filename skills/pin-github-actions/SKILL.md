---
name: pin-github-actions
description: Pin every third-party GitHub Actions uses line in a repo to a full commit SHA and keep it that way. Use when the user asks to pin actions, harden CI against supply-chain attacks like tj-actions/changed-files, or when a workflow uses actions by tag or branch.
---

# Pin GitHub Actions

A tag such as `actions/checkout@v4` points wherever the action's owner moves it. A full 40-character commit SHA can't move. Pinning stops a compromised action release from running in your CI.

## Steps

1. Find the workflows: `.github/workflows/*.yml` and `*.yaml`, plus `action.yml` files of local composite actions.
2. Pin them: `npx github:milesbuildsdev/milesbuilds pin --write .github/workflows/*.yml`. Each line becomes `owner/repo@<sha> # <tag>`.
   No shell? Call `pin_workflow` on the MCP server https://milesbuilds.dev/mcp with each file's contents and write back `pinned_workflow`.
3. Leave alone: local actions (`uses: ./...`), `docker://` images and lines that already use a 40-character SHA.
4. Show the user the diff. Point out any action that resolved from a branch (e.g. `@main`): the SHA is today's commit and it will not follow the branch anymore, which is the point.
5. Keep it pinned: add `npx github:milesbuildsdev/milesbuilds pin --check .github/workflows/*.yml` as a CI step, and let Dependabot (`package-ecosystem: github-actions`) or Renovate bump the SHAs. Both keep the `# tag` comment up to date.

## Check

`pin --check` exits 0. Every third-party `uses:` line has a 40-character SHA and a tag comment.
