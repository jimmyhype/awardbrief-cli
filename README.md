# awardbrief-cli

[![npm version](https://img.shields.io/npm/v/awardbrief-cli)](https://www.npmjs.com/package/awardbrief-cli)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

**Cross-join open Grants.gov RFPs, past USAspending.gov grant awards, and recipient ProPublica IRS Form 990 financials/EIN in one command — zero crypto wallet required.**

Powered by **[AwardBrief](https://awardbrief.hype-support.workers.dev)** (operated by **Hype Support**).

---

## Quick Start (Free Preview — No Signup Needed)

```bash
# Unified 3-source dossier in Markdown
npx awardbrief dossier "cybersecurity"

# Flat CSV export joining grants, awards & IRS 990 entities
npx awardbrief dossier "clean energy" --format csv --out clean-energy.csv

# Full structured JSON
npx awardbrief dossier "rural health" --format json

# Single-source lookups
npx awardbrief grants "AI education"
npx awardbrief awards "cybersecurity" --recipient "University"
npx awardbrief nonprofits "Red Cross"
npx awardbrief nonprofits --ein 53-0196605
```

## Full Limits with API Credits (Card / Apple Pay)

Free preview returns capped sample results. Purchase one-time, non-expiring credits at **[awardbrief.hype-support.workers.dev/#pricing](https://awardbrief.hype-support.workers.dev/#pricing)**:

- **Starter Pack — $12** (300 credits · up to 150 full 3-source dossiers)
- **Pro Pack — $29** (1,500 credits · up to 750 full 3-source dossiers)

```bash
export AWARDBRIEF_API_KEY="awb_live_..."
npx awardbrief dossier "cybersecurity" --limit 10 --format csv --out cyber.csv
```

## Also Available On
- **Interactive Web Explorer (Deep-Linkable)**: https://awardbrief.hype-support.workers.dev/?q=clean+energy
- **Topic Hub & Google Sheets `=IMPORTDATA()` CSV**: https://awardbrief.hype-support.workers.dev/topics/
- **Apify Store & Apify MCP Server (Pay-Per-Event)**: https://apify.com/fetching_xerus_i4d/awardbrief-grants-990-intel
- **OpenAPI Spec**: https://awardbrief.hype-support.workers.dev/openapi.json

Includes automatic **cross-source award benchmarks** (`medianAwardUsd`, `avgAwardUsd`, `maxAwardUsd`, `topAwardingAgency`) and recipient **`awardToRevenueRatio`** across JSON, Markdown & RFC-4180 CSV exports.

## License & Data Attribution
MIT © 2026 Hype Support (`jimmywosupport@proton.me`).  
Public data sources: Grants.gov & USAspending.gov (U.S. Government Public Domain, 17 U.S.C. § 105) and ProPublica Nonprofit Explorer API v2 (IRS Form 990 filings). Informational only; not affiliated with any government agency.
