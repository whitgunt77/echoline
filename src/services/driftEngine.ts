import {
  DecisionNode,
  DriftFinding,
  DriftSeverity,
  IssueLineageResponse,
} from "../types";

export function evaluateDriftAgainstDecisions(
  issueKey: string,
  issueText: string,
  decisions: DecisionNode[],
): IssueLineageResponse {
  const normalized = issueText.toLowerCase();
  const findings: DriftFinding[] = [];

  for (const decision of decisions) {
    if (decision.status === "superseded") continue;

    const matchedKeywords = decision.conflictKeywords.filter((kw) =>
      normalized.includes(kw.toLowerCase()),
    );

    if (matchedKeywords.length > 0) {
      const score = Math.min(95, 45 + matchedKeywords.length * 25);
      const severity: DriftSeverity =
        score >= 75 ? "high" : score >= 50 ? "medium" : "low";

      findings.push({
        decision,
        severity,
        score,
        matchedKeywords,
        reason: `Issue references "${matchedKeywords.join(", ")}" which conflicts with ${decision.key}: ${decision.constraint}`,
      });
    }
  }

  findings.sort((a, b) => b.score - a.score);

  const maxScore = findings.length > 0 ? findings[0].score : 0;
  const overallSeverity: DriftSeverity =
    maxScore >= 75
      ? "high"
      : maxScore >= 50
        ? "medium"
        : maxScore > 0
          ? "low"
          : "none";

  return {
    issueKey,
    issueSummary: issueText,
    overallSeverity,
    driftScore: maxScore,
    findings,
  };
}
