# awardbrief-cli

[![npm version](https://img.shields.io/npm/v/awardbrief-cli)](https://www.npmjs.com/package/awardbrief-cli)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

**Cross-join open Grants.gov RFPs, past USAspending.gov grant awards, recipient ProPublica IRS Form 990 financials/EIN, and NIH RePORTER v2 research projects & Contact PIs in one command — zero crypto wallet required.**

Powered by **[AwardBrief](https://awardbrief.org)** (operated by **Hype Support**).

---

## Quick Start (Free Preview — No Signup Needed)

```bash
# Unified 4-source dossier in Markdown
npx awardbrief dossier "rural health"

# Flat CSV export joining grants, awards, IRS 990 & NIH RePORTER
npx awardbrief dossier "clean energy" --format csv --out clean-energy.csv

# Full structured JSON
npx awardbrief dossier "cybersecurity" --format json

# Single-source lookups
npx awardbrief grants "AI education"
npx awardbrief awards "cybersecurity" --recipient "University"
npx awardbrief nonprofits "Red Cross"
npx awardbrief nonprofits --ein 53-0196605
npx awardbrief nih "rural health" --years 2024,2025,2026
npx awardbrief nih --org "Johns Hopkins"
```

## Full Limits with API Credits (Card / Apple Pay)

Free preview returns capped sample results. Purchase one-time, non-expiring credits at **[awardbrief.org/#pricing](https://awardbrief.org/#pricing)** (vs. typical **$99–$249/mo** grant-research subscriptions):

- **Starter Pack — $12** (300 credits · up to 150 full 4-source dossiers · $0.08/dossier)
- **Pro Pack — $29** (1,500 credits · up to 750 full 4-source dossiers · $0.039/dossier)

```bash
export AWARDBRIEF_API_KEY="awb_live_..."
npx awardbrief dossier "cybersecurity" --limit 10 --format csv --out cyber.csv
```

## Also Available On
- **Interactive Web Explorer (Deep-Linkable)**: https://awardbrief.org/?q=rural+health
- **NIH RePORTER v2 API Guide**: https://awardbrief.org/nih-reporter-grants-api/
- **Google Sheets `=IMPORTDATA()` & n8n Tracker**: https://awardbrief.org/google-sheets-federal-grants-tracker/
- **Topic Hub**: https://awardbrief.org/topics/
- **Apify Store & Apify MCP Server (Pay-Per-Event)**: https://apify.com/fetching_xerus_i4d/awardbrief-grants-990-intel
- **OpenAPI Spec**: https://awardbrief.org/openapi.json

Includes automatic **cross-source award benchmarks** (`medianAwardUsd`, `avgAwardUsd`, `maxAwardUsd`, `topAwardingAgency`), recipient **`awardToRevenueRatio`**, and **NIH RePORTER v2 `nihProjects`** across JSON, Markdown & RFC-4180 CSV exports.

## License & Data Attribution
MIT © 2026 Hype Support (`jimmywosupport@proton.me`).  
Public data sources: Grants.gov, USAspending.gov & NIH RePORTER v2 (U.S. Government Public Domain, 17 U.S.C. § 105) and ProPublica Nonprofit Explorer API v2 (IRS Form 990 filings). Informational only; not affiliated with any government agency.
