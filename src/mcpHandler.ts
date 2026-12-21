import { fetchActiveDecisions } from "./services/atlassianService";
import { evaluateDriftAgainstDecisions } from "./services/driftEngine";

interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, any>;
}

const MCP_TOOLS = [
  {
    name: "echoline_list_decisions",
    description:
      "Returns all active architectural decisions and constraints from the EchoLine Decision Registry.",
    inputSchema: {
      type: "object",
      properties: {
        repo: {
          type: "string",
          description:
            "Optional repository name to filter decisions (e.g., auth-service).",
        },
      },
    },
  },
  {
    name: "echoline_check_drift",
    description:
      "Checks a proposed code change, PR title, or ticket summary against active architectural decisions to detect drift.",
    inputSchema: {
      type: "object",
      required: ["summary"],
      properties: {
        issueKey: {
          type: "string",
          description: "Optional Jira issue key (e.g., ENG-142).",
        },
        summary: {
          type: "string",
          description:
            "Description of the proposed change or diff to check for drift.",
        },
      },
    },
  },
];

function jsonResponse(body: unknown, statusCode = 200) {
  return {
    statusCode,
    headers: { "Content-Type": ["application/json"] },
    body: JSON.stringify(body),
  };
}

export async function handleMcpRequest(event: { body?: string }) {
  let req: JsonRpcRequest;

  try {
    req = JSON.parse(event.body || "{}");
  } catch {
    return jsonResponse(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Invalid JSON payload" },
      },
      400,
    );
  }

  const { id = null, method, params = {} } = req;

  if (method === "initialize") {
    return jsonResponse({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: {
          name: "echoline-mcp",
          version: "1.0.0",
        },
      },
    });
  }

  if (method === "tools/list") {
    return jsonResponse({
      jsonrpc: "2.0",
      id,
      result: { tools: MCP_TOOLS },
    });
  }

  if (method === "tools/call") {
    const toolName = params.name;
    const args = params.arguments || {};

    const decisions = await fetchActiveDecisions();

    if (toolName === "echoline_list_decisions") {
      const filtered = args.repo
        ? decisions.filter(
            (d) => d.repo.toLowerCase() === String(args.repo).toLowerCase(),
          )
        : decisions;

      return jsonResponse({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(filtered, null, 2) }],
        },
      });
    }

    if (toolName === "echoline_check_drift") {
      const issueKey = args.issueKey || "IDE-DRAFT";
      const summary = String(args.summary || "");
      const result = evaluateDriftAgainstDecisions(
        issueKey,
        summary,
        decisions,
      );

      return jsonResponse({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        },
      });
    }

    return jsonResponse(
      {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Unknown MCP tool: ${toolName}` },
      },
      404,
    );
  }

  return jsonResponse({
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  });
}
