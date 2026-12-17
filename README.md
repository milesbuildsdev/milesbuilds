# milesbuilds

GitHub Actions security from the terminal and from your agent. The CLI, the MCP server config and the agent skills behind https://milesbuilds.dev.

## CLI

Needs Node 18+ and git. No token, no install:

```sh
npx github:milesbuildsdev/milesbuilds pin .github/workflows/ci.yml          # print the file with every uses: pinned to a SHA
npx github:milesbuildsdev/milesbuilds pin --write .github/workflows/*.yml   # pin in place
npx github:milesbuildsdev/milesbuilds pin --check .github/workflows/*.yml   # exit 1 if anything is unpinned
npx github:milesbuildsdev/milesbuilds resolve actions/checkout@v4
npx github:milesbuildsdev/milesbuilds wall microsoft
npx github:milesbuildsdev/milesbuilds ask "what is pull_request_target"
npx github:milesbuildsdev/milesbuilds preflight
```

`pin` resolves tags and branches with `git ls-remote` and never calls the GitHub API, so there's no rate limit to hit. The tag stays as a comment so Dependabot and Renovate can still bump it.

Whoever controls an action's repo can point a tag like `v4` at any commit. A 40-character SHA can't move. In November I checked the 100 most-starred repos that use Actions, and 26 pin none of their third-party actions: https://milesbuilds.dev/scan

## MCP server

Remote, read-only, no auth. Claude Code:

```sh
claude mcp add --transport http milesbuilds https://milesbuilds.dev/mcp
```

Any other client: Streamable HTTP at `https://milesbuilds.dev/mcp`. Tools: `resolve_action_ref`, `pin_workflow`, `search_workflow_wall`, `get_wall_repo`, `list_preflight_checks`. A second server at `https://milesbuilds.dev/mcp/docs` searches and reads the site. Details: https://milesbuilds.dev/developers

## Agent skills

`skills/` has three skills (SKILL.md format) that work in Claude Code, Codex and other agents that read them:

- `pin-github-actions`: pin a repo's workflows and keep them pinned.
- `github-actions-security`: review workflows for pull_request_target, script injection, missing permissions and unpinned actions.
- `vibe-app-preflight`: walk an AI-built app through 17 checks before launch.

Install with `npx skills add milesbuildsdev/milesbuilds`, or copy the folder into your agent's skills directory.

This repo is also an Agent Plugin (`plugin.json`, `mcp.json`).

## Limits

The Wall score is pattern matching on up to 40 workflow files, not an audit. A low score doesn't mean a repo is safe. For deeper checks run zizmor or actionlint.

## Contact

Wrong result or a bug: open an issue, or hello@milesbuilds.dev. MIT licensed.
