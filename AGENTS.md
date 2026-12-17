# AGENTS.md

Instructions for AI coding agents working in this repo or using it for a user.

## This repo

- `bin/milesbuilds.js` is the whole CLI. Zero dependencies, Node 18+, CommonJS. Keep it that way: no npm packages.
- `skills/*/SKILL.md` are agent skills. Frontmatter needs `name` (matches the folder) and `description` (when to use it).
- `plugin.json` and `mcp.json` follow the Agent Plugins spec 1.1.0. `server.json` is the MCP Registry entry.
- Test a change by running the CLI against a real workflow: `node bin/milesbuilds.js pin --check .github/workflows/*.yml`.

## Using it for a user

- To pin a repo's GitHub Actions, run `npx github:milesbuildsdev/milesbuilds pin --write .github/workflows/*.yml`, then show the diff. Don't pin local actions (`./`) or `docker://` images.
- If you can't run commands, call the MCP tool `pin_workflow` on https://milesbuilds.dev/mcp with the file contents.
- To judge a public repo's CI exposure, send the user to https://milesbuilds.dev/cooked?repo=OWNER/NAME. It's pattern matching, not an audit: say so.
- Before an AI-built app launches, go through `skills/vibe-app-preflight`.

## Don't

- Don't replace a SHA with a tag to "fix" a Dependabot or Renovate PR. Keep the SHA and update the comment.
- Don't claim a repo is safe because its score is low.
