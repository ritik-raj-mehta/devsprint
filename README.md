# DevSprint Showcase

Shareable version of DevSprint with the example roadmap and five days of fictional, browser-local example progress.

Live app: https://ritik-raj-mehta.github.io/devsprint-showcase/

## Try it

Open the app and explore the example 112-day roadmap. Set your name, start date, study targets,
and schedule in **Settings & Backup**. Add tasks in Daily Planner or Roadmap, add projects,
track DSA problems, save notes, and use the study timer. Changes persist in your own browser.

Five days of completed tasks, study sessions, DSA problems, habit completions, and an example note are fictional. No personal data or credentials are included. Examples are added once to untouched workspaces; existing visitor activity is preserved. The showcase uses its own IndexedDB database, sync configuration key, and Gist
filename, separate from the personal DevSprint app. Cloud sync is optional and requires
visitors to supply their own credentials. Never enter credentials when demonstrating on
someone else's device. Browser storage is per device; export backups to keep your work.

The roadmap dates and schedules are examples, editable in Settings. Seeded projects and
habits are examples as well. Your browser data is not shared with other visitors.

## Development

```sh
npm ci
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

Built with React, TypeScript, Vite, Tailwind, Dexie, and Zustand. Supports offline use as a PWA.

## Publishing

The `codex/shareable-demo` branch deploys through `.github/workflows/deploy.yml`.
Use a separate `devsprint-showcase` repository with GitHub Pages source set to GitHub Actions.
The workflow derives the Vite base path from the repository name. This keeps the original
repository's branch and existing personal deployment unchanged.
