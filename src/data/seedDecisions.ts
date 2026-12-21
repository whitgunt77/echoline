import { DecisionNode } from "../types";

export const SEED_DECISIONS: DecisionNode[] = [
  {
    id: "dec-014",
    key: "RFC-014",
    title: "Drop Redis Sessions in Favor of Stateless JWTs",
    status: "active",
    owner: "Maya Patel (Staff Backend)",
    date: "2026-06-12",
    repo: "auth-service",
    tags: ["auth", "security", "redis", "jwt"],
    summary:
      "Auth service migrated away from server-side Redis sessions to short-lived stateless JWTs with rotating refresh tokens to eliminate session-store outages.",
    constraint:
      "Do not introduce Redis-backed session storage in auth-service.",
    conflictKeywords: [
      "redis",
      "session",
      "express-session",
      "session-store",
      "sticky",
    ],
    url: "https://your-site.atlassian.net/wiki/spaces/ENG/pages/RFC-014",
  },
  {
    id: "dec-021",
    key: "RFC-021",
    title: "Standardize on PgBouncer Transaction Pooling",
    status: "active",
    owner: "David Kim (Platform Infra)",
    date: "2026-08-03",
    repo: "core-api",
    tags: ["database", "postgres", "performance"],
    summary:
      "All microservices connecting to PostgreSQL must route through PgBouncer in transaction pooling mode to stay below the 400-connection ceiling.",
    constraint:
      "Avoid session-level prepared statements or direct RDS connections.",
    conflictKeywords: [
      "direct connection",
      "prepared statement",
      "max_connections",
      "pool size",
    ],
    url: "https://your-site.atlassian.net/wiki/spaces/ENG/pages/RFC-021",
  },
  {
    id: "dec-009",
    key: "INC-204",
    title: "Retire Legacy v1 Webhook Retry Queue",
    status: "superseded",
    owner: "Elena Gomez (Integrations)",
    date: "2026-04-19",
    repo: "webhooks-worker",
    tags: ["webhooks", "queues", "reliability"],
    summary:
      "Legacy polling retry queue caused duplicate delivery storms. Superseded by exponential backoff on SQS FIFO.",
    constraint: "New integrations must use the SQS FIFO dispatcher.",
    conflictKeywords: ["cron retry", "polling queue", "v1 webhook"],
    url: "https://your-site.atlassian.net/wiki/spaces/ENG/pages/INC-204",
  },
];
