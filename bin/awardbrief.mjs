#!/usr/bin/env node
import fs from "node:fs";
import { runMcpServer } from "./mcp.mjs";

const VERSION = "0.3.0";
const DEFAULT_BASE_URL = "https://awardbrief.org";

function printHelp() {
  console.log(`AwardBrief CLI & MCP Server v${VERSION} — 4-Source US Federal Grant, Award, IRS 990 & NIH RePORTER Intel

Usage:
  awardbrief mcp                               Start zero-dependency stdio MCP server (for Claude, Cursor, Windsurf)
  awardbrief dossier "<keyword>" [options]     Unified 4-source cross-join (Grants.gov + USAspending + IRS 990 + NIH)
  awardbrief grants "<keyword>" [options]      Open federal RFPs (Grants.gov)
  awardbrief awards "<keyword>" [options]      Historical federal grant awards (USAspending.gov)
  awardbrief nonprofits "<query>" [options]    IRS Form 990 nonprofit search (ProPublica)
  awardbrief nih "<keyword>" [options]         NIH RePORTER v2 projects & Contact PIs

Options:
  --api-key <key>      AwardBrief API key (or set AWARDBRIEF_API_KEY; omit for free preview)
  --format <fmt>       Output format for dossier: json | markdown | csv (default: markdown)
  --ein <ein>          Optional target EIN (e.g. 53-0196605)
  --recipient <name>   Optional USAspending recipient filter
  --org <name>         Optional NIH RePORTER organization filter
  --years <csv>        Optional NIH fiscal years (e.g. 2024,2025,2026)
  --state <XX>         Optional 2-letter state code for nonprofits
  --limit <n>          Max results per source
  --out <file>         Write output to file instead of stdout
  --base-url <url>     Override API base URL (default: ${DEFAULT_BASE_URL})
  -v, --version        Print version
  -h, --help           Show help

Get full API credits ($12 Starter / $29 Pro one-time, vs. $99-$249/mo tools):
  https://awardbrief.org/#pricing
Google Sheets =IMPORTDATA() & n8n Guide:
  https://awardbrief.org/google-sheets-federal-grants-tracker/
Apify Store PPE & MCP Actor:
  https://apify.com/fetching_xerus_i4d/awardbrief-grants-990-intel
`);
}

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      flags.help = true;
    } else if (arg === "-v" || arg === "--version") {
      flags.version = true;
    } else if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const eq = key.indexOf("=");
      if (eq !== -1) {
        flags[key.slice(0, eq)] = key.slice(eq + 1);
      } else if (i + 1 < argv.length && !argv[i + 1].startsWith("--")) {
        flags[key] = argv[++i];
      } else {
        flags[key] = true;
      }
    } else {
      positionals.push(arg);
    }
  }
  return { positionals, flags };
}

async function main() {
  const { positionals, flags } = parseArgs(process.argv.slice(2));
  if (flags.version) {
    console.log(VERSION);
    return;
  }
  if (flags.help || positionals.length === 0) {
    printHelp();
    return;
  }

  const command = positionals[0].toLowerCase();
  if (command === "mcp") {
    runMcpServer();
    return;
  }
  const query = positionals.slice(1).join(" ").trim();
  const baseUrl = String(flags["base-url"] || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const apiKey = String(flags["api-key"] || process.env.AWARDBRIEF_API_KEY || "").trim();
  const format = String(flags.format || (command === "dossier" ? "markdown" : "json")).toLowerCase();
  const limit = flags.limit ? Number.parseInt(String(flags.limit), 10) : undefined;

  const headers = {
    Accept: format === "csv" ? "text/csv" : format === "markdown" ? "text/markdown" : "application/json",
    "User-Agent": `awardbrief-cli/${VERSION}`,
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  let response;
  if (command === "dossier") {
    if (!query && !flags.ein && !flags.recipient) {
      console.error('Error: provide a keyword, e.g. awardbrief dossier "cybersecurity"');
      process.exit(1);
    }
    headers["Content-Type"] = "application/json";
    const qs = format === "csv" || format === "markdown" ? `?format=${encodeURIComponent(format)}` : "";
    response = await fetch(`${baseUrl}/api/v1/dossier${qs}`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        keyword: query || undefined,
        ein: flags.ein ? String(flags.ein) : undefined,
        recipient: flags.recipient ? String(flags.recipient) : undefined,
        grantsLimit: Number.isFinite(limit) ? limit : undefined,
        awardsLimit: Number.isFinite(limit) ? limit : undefined,
      }),
      signal: AbortSignal.timeout(30_000),
    });
  } else if (command === "grants") {
    const p = new URLSearchParams({ q: query || "cybersecurity" });
    if (Number.isFinite(limit)) p.set("rows", String(limit));
    response = await fetch(`${baseUrl}/api/v1/grants?${p.toString()}`, {
      headers,
      signal: AbortSignal.timeout(20_000),
    });
  } else if (command === "awards") {
    const p = new URLSearchParams();
    if (query) p.set("q", query);
    if (flags.recipient) p.set("recipient", String(flags.recipient));
    if (Number.isFinite(limit)) p.set("limit", String(limit));
    response = await fetch(`${baseUrl}/api/v1/awards?${p.toString()}`, {
      headers,
      signal: AbortSignal.timeout(20_000),
    });
  } else if (command === "nonprofits") {
    const p = new URLSearchParams();
    if (flags.ein) p.set("ein", String(flags.ein));
    else p.set("q", query || "cybersecurity");
    if (flags.state) p.set("state", String(flags.state));
    if (Number.isFinite(limit)) p.set("limit", String(limit));
    response = await fetch(`${baseUrl}/api/v1/nonprofits?${p.toString()}`, {
      headers,
      signal: AbortSignal.timeout(20_000),
    });
  } else if (command === "nih") {
    const p = new URLSearchParams();
    if (query) p.set("q", query);
    if (flags.org) p.set("org", String(flags.org));
    if (flags.years) p.set("fiscalYears", String(flags.years));
    if (Number.isFinite(limit)) p.set("limit", String(limit));
    response = await fetch(`${baseUrl}/api/v1/nih?${p.toString()}`, {
      headers,
      signal: AbortSignal.timeout(20_000),
    });
  } else {
    console.error(`Unknown command: ${command}\nRun "awardbrief --help" for usage.`);
    process.exit(1);
  }

  const text = await response.text();
  if (!response.ok) {
    console.error(`AwardBrief API error (${response.status}): ${text}`);
    process.exit(1);
  }

  const output =
    format === "json"
      ? (() => {
          try {
            return JSON.stringify(JSON.parse(text), null, 2);
          } catch {
            return text;
          }
        })()
      : text;

  if (flags.out) {
    fs.writeFileSync(String(flags.out), output, "utf8");
    console.error(`Saved output to ${flags.out}`);
  } else {
    process.stdout.write(output.endsWith("\n") ? output : `${output}\n`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
