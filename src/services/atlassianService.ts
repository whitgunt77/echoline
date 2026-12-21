import api, { route } from "@forge/api";
import { kvs } from "@forge/kvs";
import { SEED_DECISIONS } from "../data/seedDecisions";
import { DecisionNode } from "../types";

export interface LiveIssueData {
  key: string;
  summary: string;
  description: string;
  labels: string[];
}

/**
 * Fetches live issue details from Jira REST API v3.
 */
export async function fetchJiraIssue(issueKey: string): Promise<LiveIssueData> {
  const res = await api
    .asApp()
    .requestJira(
      route`/rest/api/3/issue/${issueKey}?fields=summary,description,labels`,
    );

  if (!res.ok) {
    throw new Error(`Failed to fetch Jira issue ${issueKey}: ${res.status}`);
  }

  const data = await res.json();
  const fields = data.fields || {};

  // Flatten Atlassian Document Format (ADF) description text if present
  let descriptionText = "";
  if (fields.description && Array.isArray(fields.description.content)) {
    descriptionText = fields.description.content
      .map((block: { content?: Array<{ text?: string }> }) =>
        (block.content || []).map((node) => node.text || "").join(" "),
      )
      .join(" ");
  }

  return {
    key: data.key || issueKey,
    summary: fields.summary || "",
    description: descriptionText,
    labels: fields.labels || [],
  };
}

/**
 * Pulls live Confluence pages labeled "echoline-decision".
 * Falls back to SEED_DECISIONS if the Confluence space has no tagged pages yet.
 */
export async function fetchActiveDecisions(): Promise<DecisionNode[]> {
  try {
    const res = await api
      .asApp()
      .requestConfluence(
        route`/wiki/rest/api/content/search?cql=label=echoline-decision&limit=25&expand=body.storage,metadata.labels,history`,
      );

    if (!res.ok) {
      console.warn(
        `[EchoLine] Confluence search returned ${res.status}, using seed data.`,
      );
      return SEED_DECISIONS;
    }

    const data = await res.json();
    const results = data.results || [];

    if (results.length === 0) {
      return SEED_DECISIONS;
    }

    return results.map((page: any) => {
      const labels: string[] = (page.metadata?.labels?.results || []).map(
        (l: { name: string }) => l.name,
      );
      const rawHtml: string = page.body?.storage?.value || "";
      const plainText = rawHtml
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();

      return {
        id: page.id,
        key: `RFC-${page.id.slice(-3)}`,
        title: page.title || "Untitled Decision",
        status: labels.includes("superseded") ? "superseded" : "active",
        owner: page.history?.createdBy?.displayName || "Unknown Owner",
        date: (page.history?.createdDate || "").slice(0, 10) || "2026-01-01",
        repo:
          labels.find((l) => l.startsWith("repo:"))?.replace("repo:", "") ||
          "platform",
        tags: labels.filter(
          (l) => l !== "echoline-decision" && !l.startsWith("repo:"),
        ),
        summary: plainText.slice(0, 220),
        constraint: plainText.slice(0, 140),
        conflictKeywords: labels
          .filter((l) => l.startsWith("conflict:"))
          .map((l) => l.replace("conflict:", "")),
        url: page._links?.webui
          ? `${page._links.base || ""}${page._links.webui}`
          : "#",
      };
    });
  } catch (err) {
    console.warn(
      "[EchoLine] Error querying Confluence, falling back to seed decisions:",
      err,
    );
    return SEED_DECISIONS;
  }
}

/**
 * Adds a structured audit comment on a Jira issue when a user clicks an action button.
 */
export async function postJiraComment(
  issueKey: string,
  text: string,
): Promise<boolean> {
  const res = await api
    .asApp()
    .requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        body: {
          type: "doc",
          version: 1,
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text }],
            },
          ],
        },
      }),
    });
  return res.ok;
}

/**
 * Saves drift scan results to Forge Storage for the Global Decision Registry dashboard.
 */
export async function recordDriftScan(
  issueKey: string,
  score: number,
  severity: string,
) {
  await kvs.set(`drift:${issueKey}`, {
    issueKey,
    score,
    severity,
    checkedAt: new Date().toISOString(),
  });
}
