---
title: Statistics & Reports
description: View project-wide click analytics and download PDF reports in Marketix.
sidebar:
  order: 7
---

The Statistics page gives you a project-wide view of click activity across all your short links. For per-link statistics, open the individual link from the [Links list](/marketix/user/links/).

## The Statistics page

Open **Statistics** from the sidebar to see click analytics for the current project.

### Date range

Use the **7d / 30d / 90d** buttons in the top-right area to switch between the last 7, 30, or 90 days. The default is 30 days. All metrics and charts on the page update when you change the range.

### Summary cards

Two summary cards show all-time project-wide totals — they are **not** affected by the date-range selector:

- **Total clicks** — every redirect event recorded across all links in the project since the project was created.
- **Unique clicks** — deduplicated click count (one per visitor per link per day) across all time.

### Clicks over time

A bar chart shows daily click totals for the selected period. Hover over a bar to see the exact count and date.

### Top links

A table lists up to 10 links ordered by total click count. Each row shows the short link (domain and slug) and its click count. Clicking a row opens that link's individual statistics page.

### Breakdown tables

Four breakdown tables appear below the chart, showing the distribution of clicks by:

| Table | Groups clicks by |
|-------|-----------------|
| Countries | Visitor country (from GeoIP lookup) |
| Browsers | Browser name detected from the User-Agent |
| OS | Operating system detected from the User-Agent |
| Referrers | Referring domain |

Each row shows the label, raw count, and a percentage bar relative to the top entry in that table. Up to 8 results are shown for each dimension.

:::note
Country detection depends on the GeoIP database configured for the installation. If the database is not installed or out of date, country data will be absent. See the [Operations](/marketix/admin/operations/) guide for setup instructions.
:::

## Downloading a PDF report

Click **Download PDF** (top-right, next to the date range selector) to open the report download panel.

:::tip
This downloads a report on demand. To have reports emailed to you (or others) automatically on a schedule — with optional CSV and PDF attachments — use [Scheduled Reports](/marketix/user/scheduled-reports/).
:::

### Choosing a date range for the report

The panel offers two ways to specify the range:

**Preset** — Click **7d**, **30d**, or **90d** to download the report for the last 7, 30, or 90 days immediately.

**Custom** — Pick a **from** and **to** date, then click **Download range**. Custom ranges can span up to 366 days and cannot extend into the future.

### Project-level PDF content

The downloaded file is an A4 PDF named `report-<project-slug>-<YYYYMMDD>-<YYYYMMDD>.pdf`. It contains:

- Report title and project name
- Date range label and generation timestamp
- Total clicks and unique clicks for the period
- Daily clicks time-series chart
- Breakdowns by country, city, browser, OS, and referrer domain
- Top 10 links by click count for the period

### Per-link PDF report

Each link's statistics page also has a **Download PDF** button. The per-link report is named `link-<slug>-<project-slug>-<YYYYMMDD>-<YYYYMMDD>.pdf` and contains the same metrics scoped to that single link, plus a table of recent individual click events (country, city, browser, OS, referrer, timestamp).

Both report types open in a new browser tab and download automatically.
