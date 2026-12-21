# Privacy Policy for EchoLine

**Last Updated:** December 21, 2026
**Developer:** Whitney Gunter
**Contact:** [whitgunt77@gmail.com](mailto:whitgunt77@gmail.com)

---

## 1. Overview

EchoLine ("the App") is an architectural memory and decision drift detection app built on Atlassian’s Forge serverless platform for Jira and Confluence. Your privacy matters, and EchoLine is designed to operate entirely within Atlassian’s infrastructure without collecting, selling, or transmitting personal data to external third-party servers.

---

## 2. Information EchoLine Accesses

To detect architectural decision drift and trace Jira issues against Confluence RFCs, EchoLine requests the following minimum Atlassian Forge scopes:

- `read:jira-work` — Reads Jira issue keys, summaries, descriptions, and labels to evaluate potential drift.
- `write:jira-work` — Posts review comments to a Jira issue only when a user explicitly clicks an action such as **Ping Owner**.
- `read:confluence-content.all`, `read:confluence-space.summary`, `search:confluence` — Searches Confluence pages labeled `echoline-decision` to load active architectural decisions.
- `storage:app` — Stores non-personal drift scan metadata in Atlassian Forge Key-Value Store (`@forge/kvs`).

---

## 3. Data Storage & Personal Data

- **No Personal Data Stored:** EchoLine does **not** collect, store, or cache personal data (such as names, email addresses, or Atlassian `AccountID` values) in any external database or persistent storage.
- **What Is Stored:** Only lightweight, non-personal scan metadata—specifically the Jira `issueKey`, calculated `driftScore`, and `severity` level—is stored in Atlassian's tenant-isolated Forge Key-Value Store (`@forge/kvs`).
- **No External Data Transfers:** EchoLine does not send your Jira or Confluence data to external AI/LLM providers, analytics platforms, or third-party servers. All processing executes inside Atlassian’s Forge runtime (`nodejs22.x`).

---

## 4. Model Context Protocol (MCP) Endpoint

EchoLine exposes a Forge `webtrigger` JSON-RPC 2.0 endpoint (`echoline-mcp-endpoint`) that allows authorized IDE coding agents to query active architectural decisions (`echoline_list_decisions`) and check proposed changes for drift (`echoline_check_drift`). Requests are evaluated in real time on Forge; proposed change summaries passed to this endpoint are not permanently logged or stored by EchoLine.

---

## 5. Data Retention & Removal

- Because EchoLine relies exclusively on Atlassian Forge storage (`@forge/kvs`), uninstalling EchoLine from your Jira or Confluence site automatically revokes its API access and removes its ability to read any site content.
- If you have questions about data handling or want to request manual verification of removal, contact **Whitney Gunter** at the email listed below.

---

## 6. Changes to This Policy

This Privacy Policy may be updated from time to time as EchoLine evolves. Any updates will be reflected by the "Last Updated" date at the top of this document.

---

## 7. Contact

If you have any questions regarding this Privacy Policy or EchoLine's security practices, please reach out to:

- **Developer:** Whitney Gunter
- **Email:** [whitgunt77@gmail.com](mailto:whitgunt77@gmail.com)
