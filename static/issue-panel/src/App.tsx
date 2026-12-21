import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  ShieldAlert,
  ShieldCheck,
  User,
  Sparkles,
  RefreshCw,
} from "lucide-react";

type DriftSeverity = "none" | "low" | "medium" | "high";

interface DecisionNode {
  id: string;
  key: string;
  title: string;
  status: "active" | "superseded" | "proposed";
  owner: string;
  date: string;
  repo: string;
  tags: string[];
  summary: string;
  constraint: string;
  conflictKeywords: string[];
  url: string;
}

interface DriftFinding {
  decision: DecisionNode;
  severity: DriftSeverity;
  score: number;
  matchedKeywords: string[];
  reason: string;
}

interface IssueLineageResponse {
  issueKey: string;
  issueSummary: string;
  overallSeverity: DriftSeverity;
  driftScore: number;
  findings: DriftFinding[];
}

// Fallback data so you can preview the UI locally with `npm run dev`
const LOCAL_FALLBACK: IssueLineageResponse = {
  issueKey: "EN-1",
  issueSummary: "Re-enable Redis session store for auth-service sticky login",
  overallSeverity: "high",
  driftScore: 95,
  findings: [
    {
      decision: {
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
      severity: "high",
      score: 95,
      matchedKeywords: ["redis", "session", "sticky"],
      reason:
        'Issue references "redis, session, sticky" which conflicts with RFC-014: Do not introduce Redis-backed session storage in auth-service.',
    },
  ],
};

const SEVERITY_STYLES: Record<
  DriftSeverity,
  { bg: string; text: string; border: string; label: string }
> = {
  high: {
    bg: "#FFEBE6",
    text: "#BF2600",
    border: "#FF8F73",
    label: "High Drift",
  },
  medium: {
    bg: "#FFFAE6",
    text: "#974F0C",
    border: "#FFC400",
    label: "Medium Drift",
  },
  low: {
    bg: "#DEEBFF",
    text: "#0747A6",
    border: "#4C9AFF",
    label: "Low Drift",
  },
  none: { bg: "#E3FCEF", text: "#006644", border: "#57D9A3", label: "Aligned" },
};

export function App() {
  const [data, setData] = useState<IssueLineageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionToast, setActionToast] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadLineage = async () => {
      try {
        const { invoke } = await import("@forge/bridge");
        const response = (await invoke("getIssueLineage", {
          summary:
            "Re-enable Redis session store for auth-service sticky login",
        })) as IssueLineageResponse;
        if (isMounted) setData(response);
      } catch {
        // Running outside Forge iframe (local browser preview)
        if (isMounted) setData(LOCAL_FALLBACK);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadLineage();

    return () => {
      isMounted = false;
    };
  }, []);

  const triggerToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(null), 3000);
  };

  if (loading || !data) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingState}>
          <RefreshCw
            size={18}
            style={{ animation: "spin 1s linear infinite" }}
          />
          <span>Tracing Teamwork Graph for decision drift…</span>
        </div>
      </div>
    );
  }

  const badge = SEVERITY_STYLES[data.overallSeverity];

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {data.overallSeverity === "none" ? (
            <ShieldCheck size={20} color="#006644" />
          ) : (
            <ShieldAlert size={20} color={badge.text} />
          )}
          <span style={styles.title}>EchoLine</span>
          <span style={styles.subtitle}>Decision Lineage</span>
        </div>

        <div
          style={{
            ...styles.badge,
            backgroundColor: badge.bg,
            color: badge.text,
            border: `1px solid ${badge.border}`,
          }}
        >
          {badge.label} · {data.driftScore}/100
        </div>
      </div>

      {/* Lineage Map */}
      <div style={styles.lineageBox}>
        <div style={styles.lineageLabel}>Context Trace</div>
        <div style={styles.lineageRow}>
          <div style={styles.nodeIssue}>
            <span style={styles.nodeKey}>{data.issueKey}</span>
            <span style={styles.nodeCaption}>Current Issue</span>
          </div>

          <div style={styles.connector}>
            <span style={styles.connectorLine} />
            <span style={styles.connectorTag}>
              {data.findings.length > 0 ? "conflicts with" : "aligned with"}
            </span>
            <span style={styles.connectorLine} />
          </div>

          <div style={styles.nodeRfc}>
            <span style={styles.nodeKey}>
              {data.findings[0]?.decision.key || "No Conflicts"}
            </span>
            <span style={styles.nodeCaption}>
              {data.findings[0]?.decision.repo || "Active RFCs"}
            </span>
          </div>
        </div>
      </div>

      {/* Findings List */}
      {data.findings.length === 0 ? (
        <div style={styles.emptyCard}>
          <CheckCircle2 size={20} color="#006644" />
          <div>
            <strong>No architectural drift detected.</strong>
            <p style={{ margin: "4px 0 0", color: "#5E6C84", fontSize: 13 }}>
              This issue aligns with all active decisions in the registry.
            </p>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {data.findings.map((finding) => {
            const fStyle = SEVERITY_STYLES[finding.severity];
            return (
              <div key={finding.decision.id} style={styles.card}>
                <div style={styles.cardHeader}>
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 6 }}
                  >
                    <AlertTriangle size={15} color={fStyle.text} />
                    <strong style={{ fontSize: 13, color: "#172B4D" }}>
                      {finding.decision.key}: {finding.decision.title}
                    </strong>
                  </div>
                  <a
                    href={finding.decision.url}
                    target="_blank"
                    rel="noreferrer"
                    style={styles.link}
                  >
                    Open RFC <ExternalLink size={12} />
                  </a>
                </div>

                <p style={styles.reason}>{finding.reason}</p>

                <div style={styles.metaRow}>
                  <span style={styles.metaItem}>
                    <User size={12} /> {finding.decision.owner}
                  </span>
                  <span style={styles.metaItem}>
                    <GitBranch size={12} /> {finding.decision.repo}
                  </span>
                  <span style={styles.metaItem}>
                    Decided {finding.decision.date}
                  </span>
                </div>

                <div style={styles.keywordRow}>
                  {finding.matchedKeywords.map((kw) => (
                    <span key={kw} style={styles.keywordChip}>
                      {kw}
                    </span>
                  ))}
                </div>

                {/* Actions */}
                <div style={styles.actions}>
                  <button
                    style={styles.primaryBtn}
                    onClick={() =>
                      triggerToast(
                        `Assigned @EchoLine Guard to draft a migration plan for ${data.issueKey}`,
                      )
                    }
                  >
                    <Sparkles size={13} /> Ask EchoLine Guard
                  </button>
                  <button
                    style={styles.secondaryBtn}
                    onClick={() =>
                      triggerToast(
                        `Notified ${finding.decision.owner} for review`,
                      )
                    }
                  >
                    Ping Owner
                  </button>
                  <button
                    style={styles.ghostBtn}
                    onClick={() =>
                      triggerToast(
                        `Marked ${finding.decision.key} as superseded draft`,
                      )
                    }
                  >
                    Update RFC
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Toast Feedback */}
      {actionToast && <div style={styles.toast}>{actionToast}</div>}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, sans-serif',
    color: "#172B4D",
    padding: "12px 14px",
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    textAlign: "left",
    maxWidth: 720,
    margin: "0 auto",
  },
  loadingState: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "24px 0",
    color: "#5E6C84",
    fontSize: 13,
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 15,
    fontWeight: 700,
    color: "#172B4D",
  },
  subtitle: {
    fontSize: 12,
    color: "#6B778C",
    paddingLeft: 6,
    borderLeft: "1px solid #DFE1E6",
  },
  badge: {
    fontSize: 11,
    fontWeight: 700,
    padding: "3px 8px",
    borderRadius: 12,
    textTransform: "uppercase",
    letterSpacing: "0.03em",
  },
  lineageBox: {
    backgroundColor: "#F4F5F7",
    border: "1px solid #DFE1E6",
    borderRadius: 6,
    padding: "10px 12px",
    marginBottom: 12,
  },
  lineageLabel: {
    fontSize: 10,
    fontWeight: 700,
    textTransform: "uppercase",
    color: "#6B778C",
    marginBottom: 8,
    letterSpacing: "0.04em",
  },
  lineageRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  nodeIssue: {
    backgroundColor: "#FFFFFF",
    border: "1px solid #0052CC",
    borderRadius: 6,
    padding: "6px 10px",
    display: "flex",
    flexDirection: "column",
    minWidth: 105,
  },
  nodeRfc: {
    backgroundColor: "#FFFFFF",
    border: "1px solid #FF8F73",
    borderRadius: 6,
    padding: "6px 10px",
    display: "flex",
    flexDirection: "column",
    minWidth: 105,
  },
  nodeKey: {
    fontSize: 12,
    fontWeight: 700,
    color: "#172B4D",
  },
  nodeCaption: {
    fontSize: 10,
    color: "#5E6C84",
  },
  connector: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    gap: 4,
  },
  connectorLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#C1C7D0",
  },
  connectorTag: {
    fontSize: 10,
    fontWeight: 600,
    color: "#BF2600",
    whiteSpace: "nowrap",
  },
  card: {
    border: "1px solid #DFE1E6",
    borderRadius: 6,
    padding: "12px",
    backgroundColor: "#FAFBFC",
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  link: {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    fontSize: 12,
    color: "#0052CC",
    textDecoration: "none",
    fontWeight: 500,
    whiteSpace: "nowrap",
  },
  reason: {
    margin: "0 0 8px",
    fontSize: 12.5,
    lineHeight: 1.45,
    color: "#344563",
  },
  metaRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 12,
    fontSize: 11.5,
    color: "#5E6C84",
    marginBottom: 8,
  },
  metaItem: {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
  },
  keywordRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 12,
  },
  keywordChip: {
    fontSize: 11,
    fontWeight: 600,
    backgroundColor: "#FFEBE6",
    color: "#BF2600",
    padding: "2px 7px",
    borderRadius: 4,
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
  },
  primaryBtn: {
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#0052CC",
    color: "#FFFFFF",
    border: "none",
    borderRadius: 4,
    padding: "6px 10px",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
  },
  secondaryBtn: {
    backgroundColor: "#FFFFFF",
    color: "#172B4D",
    border: "1px solid #C1C7D0",
    borderRadius: 4,
    padding: "6px 10px",
    fontSize: 12,
    fontWeight: 500,
    cursor: "pointer",
  },
  ghostBtn: {
    backgroundColor: "transparent",
    color: "#42526E",
    border: "none",
    borderRadius: 4,
    padding: "6px 8px",
    fontSize: 12,
    fontWeight: 500,
    cursor: "pointer",
  },
  emptyCard: {
    display: "flex",
    alignItems: "flex-start",
    gap: 10,
    padding: 14,
    borderRadius: 6,
    backgroundColor: "#E3FCEF",
    border: "1px solid #57D9A3",
  },
  toast: {
    marginTop: 10,
    padding: "8px 12px",
    borderRadius: 4,
    backgroundColor: "#172B4D",
    color: "#FFFFFF",
    fontSize: 12,
  },
};

export default App;
