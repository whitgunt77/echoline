import Resolver from "@forge/resolver";
import {
  fetchActiveDecisions,
  fetchJiraIssue,
  postJiraComment,
  recordDriftScan,
} from "./services/atlassianService";
import { evaluateDriftAgainstDecisions } from "./services/driftEngine";

const resolver = new Resolver();

resolver.define("getIssueLineage", async (req) => {
  const contextIssueKey = (req.context as any)?.extension?.issue?.key as
    | string
    | undefined;
  const issueKey =
    (req.payload?.issueKey as string) || contextIssueKey || "ENG-142";

  let textToCheck = (req.payload?.summary as string) || "";

  // When running live inside Jira, fetch the real issue summary & description
  if (contextIssueKey) {
    try {
      const liveIssue = await fetchJiraIssue(contextIssueKey);
      textToCheck = `${liveIssue.summary} ${liveIssue.description} ${liveIssue.labels.join(" ")}`;
    } catch (err) {
      console.warn("[EchoLine] Using payload fallback for issue text:", err);
    }
  }

  const decisions = await fetchActiveDecisions();
  const lineage = evaluateDriftAgainstDecisions(
    issueKey,
    textToCheck,
    decisions,
  );

  await recordDriftScan(issueKey, lineage.driftScore, lineage.overallSeverity);
  return lineage;
});

resolver.define("getAllDecisions", async () => {
  return fetchActiveDecisions();
});

resolver.define("pingOwner", async (req) => {
  const issueKey = req.payload?.issueKey as string;
  const owner = req.payload?.owner as string;
  const decisionKey = req.payload?.decisionKey as string;

  if (!issueKey || !owner) return { ok: false };

  const ok = await postJiraComment(
    issueKey,
    `[EchoLine Guard] Flagged potential architectural drift against ${decisionKey}. Requesting review from ${owner}.`,
  );
  return { ok };
});

export const handler = resolver.getDefinitions();

// Rovo Action Handler
export async function checkDriftAction(payload: {
  issueKey: string;
  summary: string;
}) {
  const decisions = await fetchActiveDecisions();
  return evaluateDriftAgainstDecisions(
    payload.issueKey,
    payload.summary,
    decisions,
  );
}

// Jira Issue Created Trigger
export async function onIssueCreated(event: {
  issue?: { key?: string; fields?: { summary?: string } };
}) {
  const key = event.issue?.key || "UNKNOWN";
  const summary = event.issue?.fields?.summary || "";
  const decisions = await fetchActiveDecisions();
  const result = evaluateDriftAgainstDecisions(key, summary, decisions);

  await recordDriftScan(key, result.driftScore, result.overallSeverity);
  console.log(
    `[EchoLine] Trigger scan ${key}: severity=${result.overallSeverity} score=${result.driftScore}`,
  );
}

// Rovo Action 2: Find Decision Owner
export async function findDecisionOwnerAction(payload: {
  repo?: string;
  keyword?: string;
}) {
  const decisions = await fetchActiveDecisions();
  const repoQuery = (payload.repo || "").toLowerCase();
  const keywordQuery = (payload.keyword || "").toLowerCase();

  const matches = decisions.filter((d) => {
    const repoMatch = repoQuery
      ? d.repo.toLowerCase().includes(repoQuery)
      : true;
    const kwMatch = keywordQuery
      ? d.title.toLowerCase().includes(keywordQuery) ||
        d.summary.toLowerCase().includes(keywordQuery) ||
        d.tags.some((t) => t.toLowerCase().includes(keywordQuery))
      : true;
    return repoMatch && kwMatch;
  });

  return {
    count: matches.length,
    owners: matches.map((m) => ({
      decisionKey: m.key,
      title: m.title,
      owner: m.owner,
      repo: m.repo,
      constraint: m.constraint,
      url: m.url,
    })),
  };
}

// MCP Webtrigger Endpoint
export { handleMcpRequest } from "./mcpHandler";
