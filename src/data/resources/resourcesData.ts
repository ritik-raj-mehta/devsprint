import type {
  LearningResource,
  MachineCodingChallenge,
  ReadinessItem,
} from '@/types';

const now = '2026-12-12T00:00:00.000Z';

function res(
  id: string,
  title: string,
  url: string,
  category: string,
  description: string
): LearningResource {
  return {
    id,
    title,
    url,
    category,
    description,
    bookmarked: false,
    isSeeded: true,
    createdAt: now,
    updatedAt: now,
  };
}

export const SEED_RESOURCES: LearningResource[] = [
  res('res-striver', 'Striver A2Z DSA Sheet', 'https://takeuforward.org/', 'DSA', 'Structured A2Z DSA roadmap in C++ covering fundamentals through Dynamic Programming and Graphs.'),
  res('res-mdn', 'MDN Web Docs', 'https://developer.mozilla.org/', 'Frontend', 'Authoritative HTML, CSS, JavaScript, and Web APIs documentation.'),
  res('res-jsinfo', 'JavaScript.info', 'https://javascript.info/', 'JavaScript', 'Modern JavaScript tutorial covering closures, prototypes, event loop, and async internals.'),
  res('res-namaste-js', 'Namaste JavaScript (Akshay Saini)', 'https://www.youtube.com/playlist?list=PLlasXeu85E9cQ32gLCvAvr9vNaUccPVNP', 'JavaScript', 'Deep dive into execution context, hoisting, closures, event loop, and promises.'),
  res('res-react', 'React Official Docs', 'https://react.dev/learn', 'React', 'Official React documentation covering hooks, state, reconciliation, and patterns.'),
  res('res-rtk', 'Redux Toolkit', 'https://redux.js.org/', 'React', 'Official Redux Toolkit docs for slices, store setup, and async thunks.'),
  res('res-tanstack', 'TanStack Query', 'https://tanstack.com/query/latest', 'React', 'Server-state management, caching, mutations, and query invalidation.'),
  res('res-node', 'Node.js Learn', 'https://nodejs.org/en/learn', 'Backend', 'Official Node.js guides on runtime, modules, streams, and async I/O.'),
  res('res-express', 'Express.js', 'https://expressjs.com/', 'Backend', 'Routing, middleware, error handling, and REST API design in Express.'),
  res('res-mongo', 'MongoDB University / Docs', 'https://learn.mongodb.com/', 'Database', 'Document modeling, Mongoose schemas, aggregation pipelines, and indexing.'),
  res('res-ts', 'TypeScript Docs', 'https://www.typescriptlang.org/docs/', 'TypeScript', 'Type system, narrowing, generics, utility types, and strict compiler checks.'),
  res('res-sqlbolt', 'SQLBolt', 'https://sqlbolt.com/', 'SQL', 'Interactive SQL exercises covering SELECT, JOINs, aggregations, and subqueries.'),
  res('res-pg', 'PostgreSQL Documentation', 'https://www.postgresql.org/docs/', 'SQL', 'Relational design, indexes, transactions, CTEs, and window functions.'),
  res('res-prisma', 'Prisma Docs', 'https://www.prisma.io/docs', 'Database', 'Schema modeling, migrations, relational queries, and transactions.'),
  res('res-nextjs', 'Next.js Learn', 'https://nextjs.org/learn', 'Full Stack', 'App Router, server/client components, SSR/SSG, caching, and middleware.'),
  res('res-nestjs', 'NestJS Documentation', 'https://docs.nestjs.com/', 'Backend', 'Modules, DI, DTOs, guards, pipes, interceptors, and exception filters.'),
  res('res-redis', 'Redis Documentation', 'https://redis.io/docs/latest/', 'Backend', 'In-memory caching, TTL, cache-aside pattern, and pub/sub.'),
  res('res-docker', 'Docker Get Started', 'https://docs.docker.com/get-started/', 'DevOps', 'Images, containers, multi-stage Dockerfiles, volumes, and Compose.'),
  res('res-gha', 'GitHub Actions Docs', 'https://docs.github.com/en/actions', 'DevOps', 'Automated CI/CD test, lint, build, and deployment workflows.'),
  res('res-sdp', 'System Design Primer', 'https://github.com/donnemartin/system-design-primer', 'System Design', 'Scalability, caching, load balancing, sharding, and classic HLD case studies.'),
  res('res-gfe', 'GreatFrontEnd', 'https://www.greatfrontend.com/', 'Interview Prep', 'Frontend machine coding challenges, JS trivia, and UI system design.'),
  res('res-gatesmashers', 'Gate Smashers (CS Core)', 'https://www.youtube.com/@GateSmashers', 'CS Fundamentals', 'Concise playlists for DBMS, Operating Systems, and Computer Networks.'),
  res('res-knowledgegate', 'Knowledge Gate (CS Core)', 'https://www.youtube.com/@KNOWLEDGEGATE_kg', 'CS Fundamentals', 'University and placement-focused OS, DBMS, and CN lectures.'),
];

export const SEED_MACHINE_CODING: MachineCodingChallenge[] = [
  { id: 'mc-1', title: 'Todo application with filters', targetMinutes: 45, completed: false, actualMinutes: 0, repoUrl: '', notes: '', completedAt: null, updatedAt: now },
  { id: 'mc-2', title: 'Search autocomplete', targetMinutes: 45, completed: false, actualMinutes: 0, repoUrl: '', notes: '', completedAt: null, updatedAt: now },
  { id: 'mc-3', title: 'Product listing with pagination', targetMinutes: 60, completed: false, actualMinutes: 0, repoUrl: '', notes: '', completedAt: null, updatedAt: now },
  { id: 'mc-4', title: 'Nested comments', targetMinutes: 60, completed: false, actualMinutes: 0, repoUrl: '', notes: '', completedAt: null, updatedAt: now },
  { id: 'mc-5', title: 'Shopping cart', targetMinutes: 60, completed: false, actualMinutes: 0, repoUrl: '', notes: '', completedAt: null, updatedAt: now },
  { id: 'mc-6', title: 'Kanban board', targetMinutes: 90, completed: false, actualMinutes: 0, repoUrl: '', notes: '', completedAt: null, updatedAt: now },
  { id: 'mc-7', title: 'File explorer', targetMinutes: 60, completed: false, actualMinutes: 0, repoUrl: '', notes: '', completedAt: null, updatedAt: now },
  { id: 'mc-8', title: 'REST API with authentication', targetMinutes: 90, completed: false, actualMinutes: 0, repoUrl: '', notes: '', completedAt: null, updatedAt: now },
];

export const SEED_READINESS_CHECKLIST: ReadinessItem[] = [
  { id: 'ready-1', title: 'Solve unfamiliar medium DSA problems within 30–40 minutes.', completed: false, notes: '', updatedAt: now },
  { id: 'ready-2', title: 'Explain JavaScript fundamentals without notes.', completed: false, notes: '', updatedAt: now },
  { id: 'ready-3', title: 'Build a React application independently.', completed: false, notes: '', updatedAt: now },
  { id: 'ready-4', title: 'Develop a secure REST API.', completed: false, notes: '', updatedAt: now },
  { id: 'ready-5', title: 'Solve SQL JOIN and aggregation questions.', completed: false, notes: '', updatedAt: now },
  { id: 'ready-6', title: 'Explain project architecture.', completed: false, notes: '', updatedAt: now },
  { id: 'ready-7', title: 'Answer common CS questions.', completed: false, notes: '', updatedAt: now },
  { id: 'ready-8', title: 'Design a basic scalable application.', completed: false, notes: '', updatedAt: now },
  { id: 'ready-9', title: 'Explain coding solutions clearly.', completed: false, notes: '', updatedAt: now },
  { id: 'ready-10', title: 'Complete at least five mock interviews.', completed: false, notes: '', updatedAt: now },
];
