#!/usr/bin/env node
import { createInterface } from "node:readline";

const SERVER_NAME = "awardbrief-mcp";
const SERVER_VERSION = "0.3.0";
const DEFAULT_BASE_URL = "https://awardbrief.org";
const SUPPORTED_PROTOCOLS = new Set(["2024-11-05", "2025-03-26", "2025-06-18"]);

function getBaseUrl() {
  return String(process.env.AWARDBRIEF_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
}

function getApiKey() {
  return String(process.env.AWARDBRIEF_API_KEY || "").trim();
}

const TOOLS = [
  {
    name: "awardbrief_dossier",
    description:
      "Cross-join 4 official US federal & nonprofit sources in one call: open Grants.gov RFPs, historical USAspending.gov grant winners, ProPublica IRS Form 990 financials/EIN (with awardToRevenueRatio), and NIH RePORTER v2 projects & Contact PIs. Works free (capped preview); set AWARDBRIEF_API_KEY ($12 Starter / $29 Pro one-time at https://awardbrief.org/#pricing) for full bulk limits.",
    inputSchema: {
      type: "object",
      properties: {
        keyword: { type: "string", description: "Grant topic keyword (e.g. 'rural health', 'cybersecurity', 'SBIR')." },
        ein: { type: "string", description: "Optional target nonprofit EIN (e.g. '53-0196605')." },
        recipient: { type: "string", description: "Optional USAspending recipient name filter." },
        limit: { type: "integer", minimum: 1, maximum: 15, description: "Max items per source (paid keys unlock up to 20 RFPs, 15 awards, 4 IRS 990 orgs, 10 NIH projects)." },
        format: { type: "string", enum: ["markdown", "json", "csv"], default: "markdown", description: "Output format." },
      },
      required: ["keyword"],
    },
  },
  {
    name: "awardbrief_grants",
    description:
      "Search open US federal grant opportunities from Grants.gov search2 API (free preview max 3, paid key max 25).",
    inputSchema: {
      type: "object",
      properties: {
        keyword: { type: "string", description: "Search keyword (e.g. 'clean energy', 'cybersecurity')." },
        agency: { type: "string", description: "Optional agency code filter (e.g. 'NSF', 'EPA', 'HHS')." },
        rows: { type: "integer", minimum: 1, maximum: 25, description: "Max opportunities to return." },
      },
      required: ["keyword"],
    },
  },
  {
    name: "awardbrief_awards",
    description:
      "Search historical US federal grant awards from USAspending.gov v2 without Akamai 403 failures (free preview max 3, paid key max 25).",
    inputSchema: {
      type: "object",
      properties: {
        keyword: { type: "string", description: "Award keyword." },
        recipient: { type: "string", description: "Optional recipient organization filter." },
        limit: { type: "integer", minimum: 1, maximum: 25, description: "Max awards to return." },
      },
    },
  },
  {
    name: "awardbrief_nonprofits",
    description:
      "Search US nonprofits and retrieve IRS Form 990 filings (revenue, net assets, officer comp %, PDF URLs) from ProPublica Nonprofit Explorer v2 by name or EIN.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Nonprofit organization name query." },
        ein: { type: "string", description: "Exact 9-digit EIN (e.g. '53-0196605')." },
        state: { type: "string", description: "Optional 2-letter US state code (e.g. 'CA', 'DC')." },
        limit: { type: "integer", minimum: 1, maximum: 15, description: "Max organizations to return." },
      },
    },
  },
  {
    name: "awardbrief_nih",
    description:
      "Search NIH RePORTER v2 research & biomedical grants returning Contact PIs, Institutes/Centers (IC), fiscal year, award amounts, and project-details URLs.",
    inputSchema: {
      type: "object",
      properties: {
        keyword: { type: "string", description: "Research topic keyword (e.g. 'rural health', 'SBIR', 'clinical AI')." },
        org: { type: "string", description: "Optional organization name filter (e.g. 'Johns Hopkins')." },
        fiscalYears: { type: "string", description: "Optional comma-separated fiscal years (e.g. '2025,2026,2027')." },
        limit: { type: "integer", minimum: 1, maximum: 20, description: "Max NIH projects to return." },
      },
    },
  },
];

function buildHeaders(accept = "application/json") {
  const headers = {
    Accept: accept,
    "User-Agent": `${SERVER_NAME}/${SERVER_VERSION}`,
  };
  const key = getApiKey();
  if (key) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

async function callTool(name, args = {}) {
  const baseUrl = getBaseUrl();
  let url;
  let init;

  if (name === "awardbrief_dossier") {
    const keyword = String(args.keyword || "").trim();
    const ein = args.ein ? String(args.ein).trim() : undefined;
    const recipient = args.recipient ? String(args.recipient).trim() : undefined;
    if (!keyword && !ein && !recipient) {
      throw new Error("Provide at least one of: keyword, ein, or recipient.");
    }
    const format = String(args.format || "markdown").toLowerCase();
    const qs = format === "csv" || format === "markdown" ? `?format=${encodeURIComponent(format)}` : "";
    url = `${baseUrl}/api/v1/dossier${qs}`;
    init = {
      method: "POST",
      headers: {
        ...buildHeaders(format === "csv" ? "text/csv" : format === "markdown" ? "text/markdown" : "application/json"),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        keyword: keyword || undefined,
        ein,
        recipient,
        grantsLimit: Number.isFinite(Number(args.limit)) ? Number(args.limit) : undefined,
        awardsLimit: Number.isFinite(Number(args.limit)) ? Number(args.limit) : undefined,
      }),
      signal: AbortSignal.timeout(30_000),
    };
  } else if (name === "awardbrief_grants") {
    const p = new URLSearchParams({ q: String(args.keyword || "cybersecurity").trim() });
    if (args.agency) p.set("agency", String(args.agency).trim());
    if (Number.isFinite(Number(args.rows))) p.set("rows", String(Math.floor(Number(args.rows))));
    url = `${baseUrl}/api/v1/grants?${p.toString()}`;
    init = { headers: buildHeaders(), signal: AbortSignal.timeout(20_000) };
  } else if (name === "awardbrief_awards") {
    const p = new URLSearchParams();
    if (args.keyword) p.set("q", String(args.keyword).trim());
    if (args.recipient) p.set("recipient", String(args.recipient).trim());
    if (Number.isFinite(Number(args.limit))) p.set("limit", String(Math.floor(Number(args.limit))));
    url = `${baseUrl}/api/v1/awards?${p.toString()}`;
    init = { headers: buildHeaders(), signal: AbortSignal.timeout(20_000) };
  } else if (name === "awardbrief_nonprofits") {
    const p = new URLSearchParams();
    if (args.ein) p.set("ein", String(args.ein).trim());
    else p.set("q", String(args.query || "Red Cross").trim());
    if (args.state) p.set("state", String(args.state).trim());
    if (Number.isFinite(Number(args.limit))) p.set("limit", String(Math.floor(Number(args.limit))));
    url = `${baseUrl}/api/v1/nonprofits?${p.toString()}`;
    init = { headers: buildHeaders(), signal: AbortSignal.timeout(20_000) };
  } else if (name === "awardbrief_nih") {
    const p = new URLSearchParams();
    if (args.keyword) p.set("q", String(args.keyword).trim());
    if (args.org) p.set("org", String(args.org).trim());
    if (args.fiscalYears) p.set("fiscalYears", String(args.fiscalYears).trim());
    if (Number.isFinite(Number(args.limit))) p.set("limit", String(Math.floor(Number(args.limit))));
    url = `${baseUrl}/api/v1/nih?${p.toString()}`;
    init = { headers: buildHeaders(), signal: AbortSignal.timeout(20_000) };
  } else {
    throw new Error(`Unknown tool: ${name}`);
  }

  const res = await fetch(url, init);
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`AwardBrief API error (${res.status}): ${text.slice(0, 600)}`);
  }
  return text;
}

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

async function handleMessage(raw) {
  let msg;
  try {
    msg = JSON.parse(raw);
  } catch {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
    return;
  }
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0") {
    return;
  }

  const hasId = Object.prototype.hasOwnProperty.call(msg, "id") && msg.id !== undefined;
  const { id, method, params } = msg;

  // Notifications require no response
  if (!hasId || String(method || "").startsWith("notifications/")) {
    return;
  }

  if (method === "initialize") {
    const reqProto = String(params?.protocolVersion || "2024-11-05");
    send({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: SUPPORTED_PROTOCOLS.has(reqProto) ? reqProto : "2024-11-05",
        capabilities: {
          tools: { listChanged: false },
        },
        serverInfo: {
          name: SERVER_NAME,
          version: SERVER_VERSION,
        },
      },
    });
    return;
  }

  if (method === "ping") {
    send({ jsonrpc: "2.0", id, result: {} });
    return;
  }

  if (method === "tools/list") {
    send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    return;
  }

  if (method === "tools/call") {
    const toolName = String(params?.name || "");
    const toolArgs = params?.arguments && typeof params.arguments === "object" ? params.arguments : {};
    try {
      const output = await callTool(toolName, toolArgs);
      send({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: output }],
          isError: false,
        },
      });
    } catch (err) {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: err instanceof Error ? err.message : String(err) }],
          isError: true,
        },
      });
    }
    return;
  }

  send({
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  });
}

export function runMcpServer() {
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    handleMessage(trimmed).catch((err) => {
      process.stderr.write(`[${SERVER_NAME}] internal error: ${err instanceof Error ? err.message : String(err)}\n`);
    });
  });
}

// Run when invoked directly via `awardbrief-mcp` or `node bin/mcp.mjs`
if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}` || process.argv[1]?.endsWith("mcp.mjs")) {
  runMcpServer();
}
