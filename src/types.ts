export type DriftSeverity = "none" | "low" | "medium" | "high";

export interface DecisionNode {
  id: string;
  key: string; // e.g., "RFC-014"
  title: string;
  status: "active" | "superseded" | "proposed";
  owner: string;
  date: string; // ISO date
  repo: string;
  tags: string[];
  summary: string;
  constraint: string; // The rule teams must not violate
  conflictKeywords: string[];
  url: string;
}

export interface DriftFinding {
  decision: DecisionNode;
  severity: DriftSeverity;
  score: number; // 0 - 100
  matchedKeywords: string[];
  reason: string;
}

export interface IssueLineageResponse {
  issueKey: string;
  issueSummary: string;
  overallSeverity: DriftSeverity;
  driftScore: number;
  findings: DriftFinding[];
}
