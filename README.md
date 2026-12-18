# CodeGuardian AI

**[Open the live website](https://codeguardian-folt4.workspace-091026.chatgpt.site)**

Review JavaScript and TypeScript in your browser. Try the sample project, paste code, upload source files or import a public GitHub repository.

## Try it

1. Choose **Load sample project** to open a six-file checkout example.
2. Open the high-priority finding in `src/checkout.ts`. The condition assigns `true` to `paid`, so checkout runs even when the customer has not paid.
3. Follow local imports in **Dependencies**, inspect code in **Files** and download a Markdown report.

## How it works

- React renders the dashboard. A browser worker uses the TypeScript parser to inspect code without running it.
- Source search ranks excerpts by keyword and file name. When the browser has an on-device language model ready, the assistant can draft fixes, tests, documentation and pull request descriptions. Verify generated suggestions before using them.
- Guest reviews stay in the current tab and disappear on refresh. Signed-in projects use Sites identity and Cloudflare D1 storage. Share projects only with trusted members. Individual access revocation is not implemented.
- GitHub imports are read-only and limited to 20 eligible public files. Remove sensitive data before importing. Automated checks can miss bugs and flag intentional code.

## Build and test

Use Node.js 24 and npm.

```sh
npm ci
npm run build
npm run validate
node scripts/check.mjs
```

The build generates a Worker module in `dist/server/index.js`. The tests run the sample analyzer and use an in-memory SQLite database to check guest isolation, project access, collaboration and deletion.

## Hosting

This repository contains the public Sites edition. It uses a Cloudflare Worker and D1. For a separate deployment, use your own Sites project ID in `.openai/hosting.json`, bind D1 as `DB` and apply the SQL migration in `drizzle/`. The host must strip untrusted identity headers and provide verified user IDs for signed-in requests. Do not expose the Worker behind a proxy that passes through user-supplied identity headers.

The live website is deployed separately. Pushing to this repository does not automatically redeploy it.
