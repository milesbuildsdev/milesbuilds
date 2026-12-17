---
name: vibe-app-preflight
description: Run the 17 Vibe App Preflight checks on an app built with Cursor, Lovable, Bolt, Claude Code or similar before it takes real users and payments - secrets, auth, database rules, payments, abuse limits, input handling and backups. Use when the user is about to launch, add payments, or asks if their AI-built app is safe.
---

# Vibe App Preflight

Get the current list: `npx github:milesbuildsdev/milesbuilds preflight`, or read https://milesbuilds.dev/preflight.md. It has 17 checks in seven groups: keys and secrets, auth and access, database, payments, abuse and cost, input and files, running it.

For each check:

1. Test it in the codebase or against the running app, the way the check says. Don't mark anything as passing from reading code alone when the check says to call the endpoint.
2. Record pass, fail or can't tell, with the file or request that proves it.
3. For a fail, make the smallest fix and test again.

Do the secret checks first: a leaked `service_role` or `sk_live_` key is worse than everything else on the list. Rotate any key that was ever committed, even if the commit is gone.

End with a table: check, result, evidence, fix. The user can tick the same list at https://milesbuilds.dev/preflight to get a score.
