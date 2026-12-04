// ── Specularis AI Visibility Audit — MCP server (remote, Streamable HTTP) ──
// Exposes the free GEO/AEO audit as a tool inside Claude / ChatGPT / any MCP client.
// Reuses the existing n8n audit webhook as the backend engine.

import { webcrypto, createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import express from "express";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

// SDK 1.30 relies on the Web Crypto global (crypto.randomUUID); Node 18 on Railway
// doesn't expose it globally. Set it before any request is handled.
if (!globalThis.crypto) globalThis.crypto = webcrypto;

const __dirname = dirname(fileURLToPath(import.meta.url));
// Static marketing asset: the public sample audit report, served for iframe embedding
// on the Specularis site (Framer's HTML embed can't sandbox a full document).
let SAMPLE_REPORT_HTML = "";
try { SAMPLE_REPORT_HTML = readFileSync(join(__dirname, "public", "sample-report.html"), "utf8"); } catch (e) {}
let HERO_PREVIEW_HTML = "";
try { HERO_PREVIEW_HTML = readFileSync(join(__dirname, "public", "hero-preview.html"), "utf8"); } catch (e) {}
let TAMPA_ARTICLE_HTML = "";
try { TAMPA_ARTICLE_HTML = readFileSync(join(__dirname, "public", "tampa-article.html"), "utf8"); } catch (e) {}
let MINERAL_ARTICLE_HTML = "";
try { MINERAL_ARTICLE_HTML = readFileSync(join(__dirname, "public", "mineral-article.html"), "utf8"); } catch (e) {}
let CITATION_FINDER_HTML = "";
try { CITATION_FINDER_HTML = readFileSync(join(__dirname, "public", "citation-finder-demo.html"), "utf8"); } catch (e) {}
let FINDER_HTML = "";
try { FINDER_HTML = readFileSync(join(__dirname, "public", "finder.html"), "utf8"); } catch (e) {}
let GAP_IMAGE_HTML = "";
try { GAP_IMAGE_HTML = readFileSync(join(__dirname, "public", "gap-image.html"), "utf8"); } catch (e) {}
let PRESS_HTML = "";
try { PRESS_HTML = readFileSync(join(__dirname, "public", "press.html"), "utf8"); } catch (e) {}
let ADDONS_SWITCHER_HTML = "";
try { ADDONS_SWITCHER_HTML = readFileSync(join(__dirname, "public", "addons-switcher.html"), "utf8"); } catch (e) {}
let STATS_BAR_HTML = "";
try { STATS_BAR_HTML = readFileSync(join(__dirname, "public", "stats-bar.html"), "utf8"); } catch (e) {}
let DASHBOARD_HTML = "";
try { DASHBOARD_HTML = readFileSync(join(__dirname, "public", "dashboard.html"), "utf8"); } catch (e) {}
let DEEP_HTML = "";
try { DEEP_HTML = readFileSync(join(__dirname, "public", "deep.html"), "utf8"); } catch (e) {}
let SCOREBOARD_HTML = "";
try { SCOREBOARD_HTML = readFileSync(join(__dirname, "public", "scoreboard.html"), "utf8"); } catch (e) {}
let WHAT_WE_DO_HTML = "";
try { WHAT_WE_DO_HTML = readFileSync(join(__dirname, "public", "what-we-do.html"), "utf8"); } catch (e) {}
let GAP_SECTION_HTML = "";
try { GAP_SECTION_HTML = readFileSync(join(__dirname, "public", "gap-section.html"), "utf8"); } catch (e) {}
let SCHEMA_V3_TXT = "";
try { SCHEMA_V3_TXT = readFileSync(join(__dirname, "public", "schema-v3.txt"), "utf8"); } catch (e) {}
let SCAN_HTML = "";
try { SCAN_HTML = readFileSync(join(__dirname, "public", "scan.html"), "utf8"); } catch (e) {}
let REPORT_V2_HTML = "";
try { REPORT_V2_HTML = readFileSync(join(__dirname, "public", "report-v2.html"), "utf8"); } catch (e) {}
let PROOF_CARD_HTML = "";
try { PROOF_CARD_HTML = readFileSync(join(__dirname, "public", "proof-card.html"), "utf8"); } catch (e) {}
let PRICING_SWITCHER_HTML = "";
try { PRICING_SWITCHER_HTML = readFileSync(join(__dirname, "public", "pricing-switcher.html"), "utf8"); } catch (e) {}
let SAVAGE_FLIGHT_HTML = "";
try { SAVAGE_FLIGHT_HTML = readFileSync(join(__dirname, "public", "savage-flight.html"), "utf8"); } catch (e) {}
let PAVILION_HTML = "";
try { PAVILION_HTML = readFileSync(join(__dirname, "public", "pavilion-construction.html"), "utf8"); } catch (e) {}
let H2O_HTML = "";
try { H2O_HTML = readFileSync(join(__dirname, "public", "h2o-international.html"), "utf8"); } catch (e) {}
let FXMEDUS_HTML = "";
try { FXMEDUS_HTML = readFileSync(join(__dirname, "public", "fxmedus.html"), "utf8"); } catch (e) {}
let RFL_HTML = "";
try { RFL_HTML = readFileSync(join(__dirname, "public", "roaring-fork-landscapes.html"), "utf8"); } catch (e) {}
let TNP_HTML = "";
try { TNP_HTML = readFileSync(join(__dirname, "public", "top-notch-plumbing.html"), "utf8"); } catch (e) {}
let CATMAN_HTML = "";
try { CATMAN_HTML = readFileSync(join(__dirname, "public", "catman.html"), "utf8"); } catch (e) {}
let OMEGA_HTML = "";
try { OMEGA_HTML = readFileSync(join(__dirname, "public", "omega-property.html"), "utf8"); } catch (e) {}
let TOMII_HTML = "";
try { TOMII_HTML = readFileSync(join(__dirname, "public", "tomii.html"), "utf8"); } catch (e) {}
let DOCURIOUS_HTML = "";
try { DOCURIOUS_HTML = readFileSync(join(__dirname, "public", "docurious.html"), "utf8"); } catch (e) {}
let PROSPECTS_HTML = "";
try { PROSPECTS_HTML = readFileSync(join(__dirname, "public", "prospects.html"), "utf8"); } catch (e) {}
let SKYLINE_HTML = "";
try { SKYLINE_HTML = readFileSync(join(__dirname, "public", "skylinepropertyexperts.html"), "utf8"); } catch (e) {}
// Brand assets (served for schema logo/image + og); binary buffers loaded once
let LOGO_PNG = null, HEADSHOT_PNG = null;
try { LOGO_PNG = readFileSync(join(__dirname, "public", "assets", "specularis-logo.png")); } catch (e) {}
try { HEADSHOT_PNG = readFileSync(join(__dirname, "public", "assets", "adev-headshot.png")); } catch (e) {}
let MINERAL_COVER_PNG=null, MINERAL_COVER_ALT_PNG=null;
try { MINERAL_COVER_PNG = readFileSync(join(__dirname, "public", "assets", "mineral-cover.png")); } catch (e) {}
try { MINERAL_COVER_ALT_PNG = readFileSync(join(__dirname, "public", "assets", "mineral-cover-alt.png")); } catch (e) {}

// ---- config (set these as env vars on the host; safe defaults below) ----
const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL || "https://primary-production-4d44.up.railway.app/webhook/free-audit";
const CONTACT_URL = process.env.CONTACT_URL || "https://specularisinc.com/contact";
const AUDIT_URL = process.env.AUDIT_URL || "https://specularisinc.com/free-audit";
const PERPLEXITY_API_KEY = process.env.PERPLEXITY_API_KEY || ""; // set in Railway Variables
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || ""; // set in Railway Variables — adds Claude as a 2nd engine in the citation finder
const CLAUDE_TIMEOUT_MS = Number(process.env.CLAUDE_TIMEOUT_MS || 180000); // see callClaude: 80s was aborting real web-search calls
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || ""; // set in Railway Variables — adds Gemini as a 3rd engine in the citation finder
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || ""; // set in Railway Variables — adds ChatGPT as a 4th engine in the citation finder
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-5-mini"; // cheaper default; set OPENAI_MODEL=gpt-5.1 on Railway to revert instantly if a scan stops citing ChatGPT
const NOTION_TOKEN = process.env.NOTION_TOKEN || "";       // Notion internal-integration token — logs finder leads
const NOTION_LEADS_DB = process.env.NOTION_LEADS_DB || ""; // Notion database id that receives finder leads
// Deep-audit baselines: one row per run so a signed score can be compared later.
const NOTION_AUDITS_DB = process.env.NOTION_AUDITS_DB || "98fb5088-506c-43a7-a2d3-ad0114b72216";
// finder rate limits (cost guard for the public tool)
const FINDER_IP_MAX = Number(process.env.FINDER_IP_MAX || 6);                    // requests per IP per window
const FINDER_IP_WINDOW_MS = Number(process.env.FINDER_IP_WINDOW_MS || 15 * 60 * 1000); // 15 min
const FINDER_DAY_MAX = Number(process.env.FINDER_DAY_MAX || 250);                // global runs per day
const OPPORTUNITY_KEY = process.env.OPPORTUNITY_KEY || "";                       // secret gate for the expensive Opportunity Finder batch
const BADGE_SECRET = process.env.BADGE_SECRET || "specularis-badge-dev-secret";
const PORT = process.env.PORT || 3000;

// ---- helpers ----
const fetchWithTimeout = async (url, opts = {}, ms = 6000) => {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal, headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36", "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", ...(opts.headers || {}) } });
    const text = await res.text().catch(() => "");
    return { ok: res.ok, status: res.status, text };
  } catch (e) {
    return { ok: false, status: 0, text: "" };
  } finally { clearTimeout(t); }
};

const normalizeUrl = (u) => {
  let s = (u || "").trim().replace(/^\s*(https?:\/\/)+/i, "https://");
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  const m = s.match(/^https?:\/\/([^\/?#\s]+)/i);
  if (!m) return null;
  const host = m[1].toLowerCase();
  return { origin: "https://" + host, url: "https://" + host, host };
};

// quick, real snapshot so the user gets instant value before giving an email
const quickSnapshot = async (site) => {
  const [robots, home, llms] = await Promise.all([
    fetchWithTimeout(site.origin + "/robots.txt"),
    fetchWithTimeout(site.url),
    fetchWithTimeout(site.origin + "/llms.txt"),
  ]);
  const robotsText = robots.text || "";
  const bots = ["GPTBot", "ClaudeBot", "PerplexityBot", "CCBot", "Google-Extended"];
  const blocked = bots.filter((b) => {
    const blk = robotsText.match(new RegExp("user-agent:\\s*" + b.replace(/[-]/g, "\\$&") + "[\\s\\S]*?(?=user-agent:|$)", "i"));
    return blk && /disallow:\s*\/\s*(\n|$)/i.test(blk[0]);
  });
  const starBlocked = /user-agent:\s*\*[\s\S]*?disallow:\s*\/\s*(\n|$)/i.test(robotsText);
  const ldCount = (home.text.match(/application\/ld\+json/gi) || []).length;
  const types = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let mm;
  while ((mm = re.exec(home.text)) !== null) {
    try { const p = JSON.parse(mm[1]); const arr = Array.isArray(p) ? p : (p["@graph"] || [p]); for (const n of arr) if (n && n["@type"]) types.push([].concat(n["@type"]).join("/")); } catch (e) {}
    if (types.length > 8) break;
  }
  const llmsPresent = llms.ok && (llms.text || "").length > 0;
  return {
    crawlers: starBlocked ? "BLOCKED for all bots (robots.txt disallows /)" : (blocked.length ? ("partially blocked: " + blocked.join(", ")) : (robots.status === 404 ? "open (no robots.txt — default allow)" : "open to all major AI crawlers")),
    schema: ldCount ? (ldCount + " JSON-LD block(s): " + (types.length ? [...new Set(types)].join(", ") : "types unparsed")) : "no structured data (JSON-LD) found",
    llms: llmsPresent ? "present" : "missing",
    homeOk: home.ok,
  };
};


// Can this prospect realistically get INTO a cited source, or is it a rival's own
// property? That distinction is what turns a competitor list into an action plan.
// Reuses classifySource below, which already names the source type.
const isJoinable = (host) => {
  const t = classifySource("https://" + host);
  return t !== "Website / blog";
};

// Persist a deep audit as a baseline. Railway's disk resets on deploy, so a
// benchmark someone signed against has to live somewhere real.
// The paid report was thinner than the free one: numbers with no reasoning.
// One call turns the measurements into a finding and a fix per pillar. It is fed
// only what was measured, and told to say so when a pillar has nothing wrong -
// a report that invents problems on a clean pillar is worse than no report.
const deepAnalysis = async (p) => {
  if (!ANTHROPIC_API_KEY) return null;
  const runs = (p.citation && p.citation.runs) || [];
  const facts = {
    domain: p.host,
    score: p.total, grade: p.grade,
    pillars: p.pillars, pillar_max: p.pillarMax,
    questions_asked: runs.length,
    questions_naming_you: runs.filter(r => r.named > 0 || r.answerNamed).length,
    questions: runs.slice(0, 10).map(r => ({
      query: r.query, stage: r.stage,
      named_you: !!(r.named > 0 || r.answerNamed),
      sources_cited: r.sources,
      who_was_cited: (r.cited || []).map(c => c.host).slice(0, 6),
    })),
    directories_you_could_join: (p.targets || []).map(t => t.host + " (cited in " + t.citedIn + " of " + t.ofQueries + ")"),
    competitors_being_cited: (p.rivals || []).slice(0, 8).map(t => t.host + " (cited in " + t.citedIn + " of " + t.ofQueries + ")"),
    pages_crawled: p.siteWide && p.siteWide.pagesTested,
    pages_refused_to_crawlers: p.siteWide && p.siteWide.pagesBlocked,
    pages_thin_for_crawlers: p.siteWide && p.siteWide.pagesThin,
    days_since_dated_content: p.freshness && p.freshness.daysSinceUpdate,
  };
  const prompt =
    "You are writing the analysis section of an AI-visibility audit for a business owner.\n\n" +
    "MEASURED FACTS (the only thing you may assert):\n" + JSON.stringify(facts) + "\n\n" +
    "Write JSON only, no prose outside it:\n" +
    '{"headline":"<one sentence: the single most important thing this measurement shows>",' +
    '"pillars":{"offsite":{"finding":"","fix":""},"access":{"finding":"","fix":""},' +
    '"entity":{"finding":"","fix":""},"content":{"finding":"","fix":""},' +
    '"freshness":{"finding":"","fix":""},"technical":{"finding":"","fix":""}}}' + "\n\n" +
    "Rules. Cite the numbers you were given and never invent one. Where a pillar is at or near " +
    "full marks, say plainly that it is fine and that no work is needed - do not manufacture a " +
    "problem. Name the actual competitors and directories from the facts. Two or three sentences " +
    "per finding, one or two per fix. Address the reader as you. No marketing language.";
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
      body: JSON.stringify({ model: "claude-sonnet-5", max_tokens: 3000,
        thinking: { type: "disabled" },
        messages: [{ role: "user", content: prompt }] }),
    });
    if (!r.ok) return null;
    const j = await r.json();
    const txt = (j.content || []).filter(b => b.type === "text").map(b => b.text).join(" ");
    const m = txt.match(/\{[\s\S]*\}/);
    return m ? JSON.parse(m[0]) : null;
  } catch (e) { return null; }
};

// A share link points at one saved audit and nothing else. The signature covers
// the Notion page id, so a link cannot be edited to reveal another prospect's
// report, and holding one grants no ability to run new scans.
const shareSig = (pageId) =>
  createHmac("sha256", BADGE_SECRET).update("share|" + pageId).digest("base64url").slice(0, 22);

// Only what the report renders. The full payload carries 25 page probes with
// word counts and statuses that never reach the screen.
const sharePayload = (r) => ({
  host: r.host, measuredAt: r.measuredAt, proxy: r.proxy,
  total: r.total, grade: r.grade, pillars: r.pillars, pillarMax: r.pillarMax,
  siteWide: {
    pagesTested: r.siteWide && r.siteWide.pagesTested,
    pagesBlocked: r.siteWide && r.siteWide.pagesBlocked,
    pagesThin: r.siteWide && r.siteWide.pagesThin,
    // refused and dead are different findings: a crawler turned away is a problem,
    // a 404 is sitemap hygiene. Without both flags the report listed /404 as a block.
    pages: ((r.siteWide && r.siteWide.pages) || []).map(p => ({
      url: p.url, served: p.served, refused: !!p.refused, dead: !!p.dead, thin: !!p.thin,
      gptbot: { status: p.gptbot && p.gptbot.status } })),
  },
  citation: r.citation, targets: r.targets, rivals: r.rivals, analysis: r.analysis,
  quickWins: r.quickWins, suggested: r.suggested, freshness: r.freshness,
  baseline: { saved: true },
});

// Notion caps a rich_text value at 2000 characters, so the JSON is split across
// paragraph blocks and reassembled on read. Keeping it on the baseline page makes
// the report and the business record one object - delete the row, kill the link.
const CHUNK = 1800;
const writeSharePayload = async (pageId, payload) => {
  const json = JSON.stringify(payload);
  const chunks = [];
  for (let i = 0; i < json.length; i += CHUNK) chunks.push(json.slice(i, i + CHUNK));
  if (chunks.length > 95) return { stored: false, reason: "payload too large" };
  const res = await fetchWithTimeout("https://api.notion.com/v1/blocks/" + pageId + "/children", {
    method: "PATCH",
    headers: { Authorization: "Bearer " + NOTION_TOKEN, "Notion-Version": "2022-06-28", "Content-Type": "application/json" },
    body: JSON.stringify({ children: chunks.map(c => ({
      object: "block", type: "paragraph",
      paragraph: { rich_text: [{ type: "text", text: { content: c } }] },
    })) }),
  }, 20000);
  return res.ok ? { stored: true, chunks: chunks.length }
                : { stored: false, reason: "notion " + res.status };
};

const readSharePayload = async (pageId) => {
  const out = [];
  let cursor = null;
  for (let guard = 0; guard < 5; guard++) {
    const url = "https://api.notion.com/v1/blocks/" + pageId + "/children?page_size=100" +
      (cursor ? "&start_cursor=" + encodeURIComponent(cursor) : "");
    const res = await fetchWithTimeout(url, {
      headers: { Authorization: "Bearer " + NOTION_TOKEN, "Notion-Version": "2022-06-28" },
    }, 20000);
    if (!res.ok) return null;
    let j; try { j = JSON.parse(res.text); } catch (e) { return null; }
    for (const b of j.results || []) {
      const rt = b.paragraph && b.paragraph.rich_text;
      if (rt && rt.length) out.push(rt.map(t => t.plain_text || (t.text && t.text.content) || "").join(""));
    }
    if (!j.has_more) break;
    cursor = j.next_cursor;
  }
  try { return JSON.parse(out.join("")); } catch (e) { return null; }
};

const saveDeepBaseline = async (r) => {
  if (!NOTION_TOKEN || !NOTION_AUDITS_DB) return { saved: false, reason: "notion not configured" };
  const txt = (v) => [{ text: { content: String(v == null ? "" : v).slice(0, 1900) } }];
  const num = (v) => (typeof v === "number" ? v : null);
  const list = (arr) => (arr || []).slice(0, 12).map(x => x.host + " (" + x.citedIn + "/" + x.ofQueries + ")").join(", ");
  try {
    const res = await fetchWithTimeout("https://api.notion.com/v1/pages", {
      method: "POST",
      headers: { Authorization: "Bearer " + NOTION_TOKEN, "Notion-Version": "2022-06-28", "Content-Type": "application/json" },
      body: JSON.stringify({
        parent: { database_id: NOTION_AUDITS_DB },
        properties: {
          "Domain": { title: txt(r.host) },
          "Run date": { date: { start: String(r.measuredAt || new Date().toISOString()).slice(0, 10) } },
          "Total": { number: num(r.total) },
          "Grade": { select: { name: String(r.grade || "?") } },
          "Off-site": { number: num(r.pillars && r.pillars.offsite) },
          "Access": { number: num(r.pillars && r.pillars.access) },
          "Entity": { number: num(r.pillars && r.pillars.entity) },
          "Content": { number: num(r.pillars && r.pillars.content) },
          "Freshness": { number: num(r.pillars && r.pillars.freshness) },
          "Technical": { number: num(r.pillars && r.pillars.technical) },
          "Queries cited": { rich_text: txt((r.citation && r.citation.queriesWhereCited) + " of " + (r.citation && r.citation.queriesTested)) },
          "Pages tested": { number: num(r.siteWide && r.siteWide.pagesTested) },
          "Pages refused": { number: num(r.siteWide && r.siteWide.pagesBlocked) },
          "Rivals": { rich_text: txt(list(r.rivals)) },
          "Targets": { rich_text: txt(list(r.targets) || "none - every cited source is a rival's own domain") },
          "Scanned from": { select: { name: r.proxy === "residential" ? "residential" : "datacenter" } },
        },
      }),
    }, 15000);
    if (!res.ok) return { saved: false, reason: "notion " + res.status + " - is the integration shared with the database?" };
    let pageId = null;
    try { pageId = JSON.parse(res.text).id; } catch (e) {}
    if (!pageId) return { saved: true, shared: false, reason: "no page id returned" };
    const stored = await writeSharePayload(pageId, sharePayload(r)).catch(() => ({ stored: false }));
    return { saved: true, pageId, shared: !!stored.stored,
             shareUrl: stored.stored ? "/r/" + pageId + "?t=" + shareSig(pageId) : null };
  } catch (e) { return { saved: false, reason: String(e).slice(0, 120) }; }
};

// ---- Deep audit: the comprehensive version, for prospect meetings ----
// Differs from the free scan in three ways that cost real money and time, which
// is exactly why it is not on the public page:
//   1. tests pages across the site, not just the homepage
//   2. asks several buyer questions across intent stages, not one
//   3. routes through a residential proxy when PROXY_URL is set
const DEEP_KEY = process.env.DEEP_KEY || process.env.DASHBOARD_KEY || "";
const PROXY_URL = process.env.PROXY_URL || "";   // unset = datacenter IP, and we say so

// A homepage can be wide open while /blog is refused. Free scan cannot afford to
// look; this one must, because it is the single most common real-world pattern.
const probePage = async (url) => {
  const [asBrowser, asBot] = await Promise.all([
    fetchWithTimeout(url, {}, 12000),
    fetchWithTimeout(url, { headers: { "User-Agent": BOT_UAS.GPTBot } }, 12000),
  ]);
  const words = (t) => (String(t || "").replace(/<[^>]+>/g, " ").match(/\S+/g) || []).length;
  const bw = words(asBrowser.text), gw = words(asBot.text);
  const challenged = CHALLENGE_RX.test(asBot.text || "");
  const browserOk = asBrowser.ok && bw > 40;
  return {
    url,
    browser: { status: asBrowser.status, words: bw },
    gptbot: { status: asBot.status, words: gw, challenged },
    served: asBot.ok && !challenged && gw > 40,
    // The whole point of fetching twice: a page is only "blocked" when a person
    // gets in and the crawler does not. A 404 to both is a dead link, not a block.
    refused: browserOk && (!asBot.ok || challenged || gw <= 40),
    dead: !browserOk && !asBot.ok,
    thin: asBrowser.ok && bw > 300 && gw < bw * 0.4,
  };
};

const pagesFromSitemap = async (site, n = 8) => {
  const sm = await fetchWithTimeout(site.origin + "/sitemap.xml", {}, 12000);
  const locs = [...String(sm.text || "").matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map(m => m[1]);
  const same = locs.filter(u => { try { return new URL(u).host.replace(/^www\./, "") === site.host.replace(/^www\./, ""); } catch (e) { return false; } });
  const home = site.url.replace(/\/$/, "");
  const rest = same.filter(u => u.replace(/\/$/, "") !== home);
  // spread across the sitemap rather than taking the first n, which are usually
  // all top-level nav and tell you nothing about the deep pages
  const step = Math.max(1, Math.floor(rest.length / (n - 1)));
  const spread = [];
  for (let i = 0; i < rest.length && spread.length < n - 1; i += step) spread.push(rest[i]);
  return [site.url, ...spread];
};

const inferBuyerQueries = async (site) => {
  const one = await inferBuyerQuery(site);
  if (!ANTHROPIC_API_KEY) return [one.query];
  const prompt = "A business at " + site.host + ". Write three different questions a potential customer " +
    "would type into ChatGPT when they do NOT know this company exists: one ready-to-buy question, one " +
    "comparing-options question, one early-research question. Use the category and location, never the brand " +
    "name. One per line, no numbering, no quotes, each under 90 characters.";
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
      body: JSON.stringify({ model: "claude-haiku-4-5-20251001", max_tokens: 200, messages: [{ role: "user", content: prompt }] }),
    });
    if (!r.ok) return [one.query];
    const j = await r.json();
    const lines = (j.content || []).filter(b => b.type === "text").map(b => b.text).join("\n")
      .split("\n").map(x => x.replace(/^[-*\d.\s]+/, "").replace(/^["']|["']$/g, "").trim())
      .filter(x => x.length > 12 && x.length < 120 && !x.toLowerCase().includes(site.host.split(".")[0].toLowerCase()));
    return lines.length >= 2 ? lines.slice(0, 3) : [one.query];
  } catch (e) { return [one.query]; }
};

// ---- Free corroboration signals ----
// Everything here is a plain HTTP fetch against a public endpoint: no API keys, no
// per-call cost. These are the sources answer engines lean on most heavily, so they
// belong in the off-site pillar alongside the one paid citation query.
const freeCorroboration = async (site) => {
  const bare = site.host.replace(/^www\./, "");
  const brand = bare.split(".")[0].replace(/[^a-z0-9]/gi, "");
  const pretty = brand.replace(/([a-z])([A-Z])/g, "$1 $2");
  const out = { wikipedia: false, wikidata: false, wikiLinks: 0, news: 0, reddit: 0, hn: 0,
                newsTitles: [], checked: [] };

  const jget = async (u, ms = 8000) => {
    const r = await fetchWithTimeout(u, { headers: { "User-Agent": "SpecularisAudit/1.0 (+https://specularisinc.com)" } }, ms);
    if (!r.ok) return null;
    try { return JSON.parse(r.text); } catch (e) { return { _raw: r.text }; }
  };

  await Promise.all([
    // Does any Wikipedia article link out to this domain? A real editorial citation,
    // and among the strongest corroboration signals that exists.
    (async () => {
      const j = await jget("https://en.wikipedia.org/w/api.php?action=query&list=exturlusage&format=json&eulimit=10&euquery=" + encodeURIComponent(bare));
      out.wikiLinks = ((j && j.query && j.query.exturlusage) || []).length;
      out.checked.push("wikilinks");
    })().catch(() => {}),
    // Hacker News, via the public Algolia index. No key, and a source engines quote.
    (async () => {
      const j = await jget("https://hn.algolia.com/api/v1/search?hitsPerPage=20&query=" + encodeURIComponent(bare));
      out.hn = ((j && j.hits) || []).filter(h => JSON.stringify(h).toLowerCase().includes(bare)).length;
      out.checked.push("hn");
    })().catch(() => {}),
    // Wikidata: the entity backbone most engines resolve names against.
    (async () => {
      const j = await jget("https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=en&limit=5&search=" + encodeURIComponent(pretty));
      const hits = (j && j.search) || [];
      out.wikidata = hits.some(h => String(h.label || "").toLowerCase().replace(/[^a-z0-9]/g, "").includes(brand.toLowerCase()));
      out.checked.push("wikidata");
    })().catch(() => {}),
    // Wikipedia: a page here is one of the single strongest citation signals there is.
    (async () => {
      const j = await jget("https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=5&srsearch=" + encodeURIComponent(pretty));
      const hits = (j && j.query && j.query.search) || [];
      out.wikipedia = hits.some(h => String(h.title || "").toLowerCase().replace(/[^a-z0-9]/g, "").includes(brand.toLowerCase()));
      out.checked.push("wikipedia");
    })().catch(() => {}),
    // Press coverage, via the public news feed. Earned media is what engines quote.
    (async () => {
      const r = await fetchWithTimeout("https://news.google.com/rss/search?q=" + encodeURIComponent('"' + pretty + '"') + "&hl=en-US&gl=US&ceid=US:en", {}, 9000);
      const titles = [...String(r.text || "").matchAll(/<title>(?:<!\[CDATA\[)?([^<\]]{6,140})/g)].map(m => m[1]).slice(1, 12);
      out.newsTitles = titles.filter(t => t.toLowerCase().replace(/[^a-z0-9]/g, "").includes(brand.toLowerCase())).slice(0, 5);
      out.news = out.newsTitles.length;
      out.checked.push("news");
    })().catch(() => {}),
    // Community mentions. Reddit is disproportionately cited by answer engines.
    (async () => {
      const j = await jget("https://www.reddit.com/search.json?limit=15&q=" + encodeURIComponent(pretty));
      const kids = (j && j.data && j.data.children) || [];
      out.reddit = kids.filter(k => JSON.stringify(k.data || {}).toLowerCase().includes(bare)).length;
      out.checked.push("reddit");
    })().catch(() => {}),
  ]);
  return out;
};

// ---- Off-site corroboration, measured for real ----
// Being cited is the thing that actually predicts AI visibility, so it belongs in
// the score rather than behind the email gate. It costs two API calls, so cache it
// hard: a domain's citation footprint does not move hour to hour.
const CITE_TTL = 24 * 60 * 60 * 1000;   // a day. Earned citations move in weeks, not hours.
const CITE_MIN_REFRESH = 15 * 60 * 1000;  // but never let a forced re-check run more than 4x an hour
const CITE_CACHE = new Map();

// A buyer query is only as good as the description behind it. Reading the role a
// lead picked from a dropdown produces "who are the best Founder in Denver"; reading
// the site produces "who are the best structural steel contractors in Denver".
// One cheap call, strict validation, deterministic fallback.
const siteProfile = async (site) => {
  const home = await fetchWithTimeout(site.url);
  const h = home.text || "";
  const title = (h.match(/<title[^>]*>([^<]{3,140})<\/title>/i)?.[1] || "").trim();
  const desc  = (h.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{10,300})/i)?.[1] || "").trim();
  const heads = (h.match(/<h[1-3][^>]*>([\s\S]{3,120}?)<\/h[1-3]>/gi) || [])
    .map(x => x.replace(/<[^>]+>/g, " ").replace(/\s{2,}/g, " ").trim()).filter(Boolean).slice(0, 16);
  // Visible copy, so the model sees what the business says it does rather than
  // guessing from a title tag written for search engines.
  const body = h.replace(/<(script|style|nav|footer)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s{2,}/g, " ").trim().slice(0, 2200);
  const ST = "AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY";

  // Schema is the most reliable source for place and person, so read it first.
  let city = "", region = "", founder = "";
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(h)) !== null) {
    try {
      const j = JSON.parse(m[1]); const arr = Array.isArray(j) ? j : (j["@graph"] || [j]);
      for (const nd of arr) {
        const a = (nd && nd.address) || {};
        if (!city && a.addressLocality) city = String(a.addressLocality).trim();
        if (!region && a.addressRegion) region = String(a.addressRegion).trim();
        const t = String(nd && nd["@type"] || "");
        if (!founder && /Person/i.test(t) && nd.name) founder = String(nd.name).trim();
        if (!founder && nd && nd.founder && nd.founder.name) founder = String(nd.founder.name).trim();
      }
    } catch (e) {}
  }

  // "Denver, CO" in the footer is where a location usually lives - but a national
  // site lists dozens of markets, and taking the first match made compass.com
  // "Peoria, IL". One place named repeatedly is an address; many places named once
  // is a coverage map, and that business has no single city to ask about.
  if (!city) {
    const flat = h.replace(/<[^>]+>/g, " ");
    const rx = new RegExp("([A-Z][a-zA-Z]+(?: [A-Z][a-zA-Z]+)?),\\s*(" + ST + ")\\b", "g");
    const tally = new Map(); let mm2;
    while ((mm2 = rx.exec(flat)) !== null) {
      const k = mm2[1].trim() + "|" + mm2[2];
      tally.set(k, (tally.get(k) || 0) + 1);
    }
    const seen = [...tally.entries()].sort((a, b) => b[1] - a[1]);
    if (seen.length && seen.length <= 2) {
      const [k] = seen[0]; const [c, r] = k.split("|");
      city = c; region = region || r;
    }
  }
  const reachable = !!(home.ok && (home.text || "").length > 400);
  const fallback = { service: "", variants: [], capabilities: [], segment: "",
                     city, region, founder, title, reachable, via: "deterministic" };
  if (!ANTHROPIC_API_KEY) return fallback;

  const prompt =
    "Homepage of one business.\n\nTitle: " + title + "\nDescription: " + desc +
    (heads.length ? "\nHeadings: " + heads.join(" | ") : "") +
    (body ? "\nPage text: " + body : "") +
    (city ? "\nCity: " + city : "") + (region ? "\nState/Region: " + region : "") +
    "\n\nReturn ONLY JSON, no prose:\n" +
    '{"service":"<the TYPE OF COMPANY, plural, that a buyer would hire - e.g. structural steel contractors, real estate brokerages, personal injury lawyers. Never a product, listing or outcome such as homes for sale or steel products>",' +
    '"variants":["<up to 2 more specific service phrases>"],' +
    '"capabilities":["<up to 4 services as noun phrases, e.g. fabrication, field welding, permit expediting - never verb phrases like buy homes>"],' +
    '"segment":"<who they serve, e.g. commercial construction, or empty>",' +
    '"city":"<city or empty>","region":"<state or empty>"}\n' +
    "Never include the brand name. Use the words a customer would use, not marketing language. " +
    "The service field must complete the sentence \"Who are the best ___?\" and name providers you could hire.";
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
      body: JSON.stringify({ model: "claude-haiku-4-5-20251001", max_tokens: 400,
        // Same site, same queries, every run. A report that changes its questions
        // between scans cannot be compared to the one before it.
        temperature: 0,
        messages: [{ role: "user", content: prompt }] }),
    });
    if (!r.ok) return fallback;
    const j = await r.json();
    const txt = (j.content || []).filter(b => b.type === "text").map(b => b.text).join(" ");
    const raw = JSON.parse((txt.match(/\{[\s\S]*\}/) || ["{}"])[0]);
    const brand = site.host.replace(/^www\./, "").split(".")[0].toLowerCase();
    // "flawlesssteel" must also catch "Flawless Steel", so strip separators on both
    // sides before comparing - otherwise the brand rides into every query.
    const squash = (v) => String(v || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const carriesBrand = (v) => { const q = squash(v); return q.includes(brand) || brand.includes(q); };
    const clean = (v) => String(v || "").trim().replace(/\s{2,}/g, " ");
    const ok = (v) => v && v.length >= 3 && v.length <= 60 && !carriesBrand(v) &&
      !/^(how|what|why|who|which|when|where)\b/i.test(v) && !/\?/.test(v);
    const service = ok(clean(raw.service)) ? clean(raw.service) : "";
    if (!service) return fallback;
    return {
      service,
      variants: (Array.isArray(raw.variants) ? raw.variants : []).map(clean).filter(ok).slice(0, 2),
      capabilities: (Array.isArray(raw.capabilities) ? raw.capabilities : []).map(clean)
        .filter(v => v && v.length >= 3 && v.length <= 40).slice(0, 4),
      segment: ok(clean(raw.segment)) ? clean(raw.segment) : "",
      city: clean(raw.city) || city, region: clean(raw.region) || region,
      founder, title, reachable, via: "claude",
    };
  } catch (e) { return fallback; }
};

// Two sets, because they answer different questions for the reader.
// CORE is the head of the category - the queries everyone competes for, worth
// measuring because that is where the money is and where you probably lose.
// LONG TAIL is where a smaller business can actually win: a specific capability,
// for a specific buyer, in a specific place. Fewer pages answer those, so fewer
// pages have to be displaced. Ease is that logic made explicit: every extra
// qualifier narrows the field.
const buyerQueryMatrix = (p) => {
  if (!p || !p.service) return [];
  const svc = p.service;
  const city = p.city || "";
  const region = p.region || "";
  const where = city ? " in " + city : (region ? " in " + region : "");
  const wider = region && region !== city ? " in " + region : where;
  const lower = (t) => /^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t;
  const caps = (p.capabilities || []).map(lower);
  const c1 = caps[0] || "", c2 = caps[1] || "";
  const capPair = (c1 && c2) ? c1 + " and " + c2 : c1;
  const segOne = String(p.segment || "").split(/,| and /)[0].trim();
  const seg = segOne ? " for " + segOne : "";
  const v1 = p.variants[0] || svc;
  const sing = svc.replace(/ies$/, "y").replace(/s$/, "");
  const art = /^[aeiou]/i.test(sing) ? "an" : "a";
  const out = [];
  const add = (tier, stage, ease, query, why) => {
    const q = String(query).replace(/\s{2,}/g, " ").trim().slice(0, 160);
    if (q.length > 12) out.push({ tier, stage, ease, query: q, why: why || "" });
  };

  // Head of the category. High intent, high competition.
  add("core", "decision", 1, "Who are the best " + svc + where + "?");
  add("core", "decision", 1, "What company should I hire for " + v1 + wider + "?");
  add("core", "decision", 1, "Who are the most reliable " + svc + wider + "?");
  add("core", "consideration", 2, "How do I choose " + art + " " + sing + where + "?");
  add("core", "awareness", 2, "What should I look for in " + svc + "?");
  add("core", "comparison", 1, "Top " + svc + where + " compared");

  // The long tail. Each qualifier removes competitors from the answer.
  if (capPair) add("longtail", "decision", 3, "Who provides " + capPair + seg + where + "?",
    "Names a specific capability, so only providers who actually do it can be listed.");
  if (c1 && city) add("longtail", "decision", 3, "Which " + city + " " + svc + " handle " + c1 + "?",
    "Capability plus city. Very few pages answer this, so very few have to be displaced.");
  if (segOne) add("longtail", "decision", 3, "Best " + svc + " for " + segOne + where + "?",
    "Buyer-type queries are answered by far fewer sources than the open category.");
  if (segOne && c1) add("longtail", "consideration", 3, "Who does " + c1 + " for " + segOne + where + "?",
    "Capability and buyer together. This is usually the easiest question to win outright.");
  if (c1) add("longtail", "consideration", 2, "How much does " + c1 + " cost" + where + "?",
    "Cost questions are under-answered, and engines lean on whoever publishes real numbers.");
  if (c1 && city) add("longtail", "decision", 3, "I need " + c1 + " " + where.trim() + ", who should I call?",
    "Phrased the way someone actually types it when they are ready to buy.");
  if (c2) add("longtail", "consideration", 2, "What is involved in " + c2 + "?",
    "Process questions reward a clear explainer page more than they reward reputation.");
  return out;
};

const buyerQuerySet = async (site, wide = false) => {
  const one = await inferBuyerQuery(site);
  const city = one.city || "";
  // Pull the category out of the model's own question so the three stages stay
  // about the same business, not three unrelated searches.
  // Prefer the category the inference actually produced. Only fall back to
  // carving one out of the question, and only keep the result if it reads as a
  // noun phrase - otherwise every composed query inherits the mess.
  let cat = String(one.category || "").trim();
  if (!cat) {
    cat = String(one.query || "")
      .replace(/^(who are|what are|which are|who is|what is)\s+(the\s+)?(best|top|leading)?\s*/i, "")
      .replace(new RegExp("\\s+in\\s+" + city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*$", "i"), "")
      .replace(/\?+$/, "").trim();
  }
  const nounish = cat && cat.length >= 4 && cat.length <= 46 && !/\?/.test(cat) &&
    !/^(how|what|why|when|where|who|which|should|can|do|does|is|are|will|would)\b/i.test(cat) &&
    cat.split(/\s+/).length <= 6;
  if (!nounish) cat = "providers";
  const where = city ? " in " + city : "";
  const sing = cat.replace(/ies$/, "y").replace(/(companies|agencies)$/i, m => m.toLowerCase() === "companies" ? "company" : "agency").replace(/s$/, "");
  // "a AI visibility company" reads as machine-written, and these questions go to a
  // live engine and appear verbatim in the report someone reads.
  const article = /^[aeiou]/i.test(sing) ? "an" : "a";
  const core = [
    { stage: "decision",      query: "who are the best " + cat + where },
    { stage: "consideration", query: "how do I choose " + article + " " + sing + where },
    { stage: "awareness",     query: "what should I look for in " + cat + where },
  ];
  if (!wide) return core.map(q => ({ ...q, query: q.query.slice(0, 140) }));

  // Deep audit: ten questions across stage AND phrasing. Three tell you a
  // direction; ten tell you whether the pattern holds.
  return [
    ...core,
    { stage: "decision",      query: "top " + cat + where + " 2026" },
    { stage: "decision",      query: "best " + cat + " near me" },
    { stage: "comparison",    query: "compare " + cat + where },
    { stage: "comparison",    query: "is it worth hiring " + article + " " + sing },
    { stage: "problem",       query: "what does " + article + " " + sing + " actually do" },
    { stage: "problem",       query: "do I need " + article + " " + sing },
    { stage: "awareness",     query: "who are the best " + cat },   // no city: national view
  ].map(q => ({ ...q, query: q.query.replace(/\s{2,}/g, " ").slice(0, 140) }));
};

const getCitationSignal = async (site, force = false, paid = false, wide = false) => {
  const bare = site.host.replace(/^www\./, "");
  const key = bare + (wide ? "|deep" : paid ? "|paid" : "|free");
  const hit = CITE_CACHE.get(key);
  const age = hit ? Date.now() - hit.at : Infinity;
  // A forced re-check bypasses the day-long cache but still cannot be spammed.
  const stale = force ? age > CITE_MIN_REFRESH : age > CITE_TTL;
  if (hit && !stale) return Object.assign({}, hit.v, { measuredAt: hit.at, fromCache: true });
  if (paid && !PERPLEXITY_API_KEY && !ANTHROPIC_API_KEY) return null;

  try {
    // Only build the question set when we are actually going to ask it. On the free
    // tier this was calling Claude to write three queries that were then discarded.
    const qset = paid ? await buyerQuerySet(site, wide) : [];
    // Sequential, not parallel. Two simultaneous calls to a rate-limited search API
    // means one of them 429s and half the measurement silently comes back empty.
    // The unbranded buyer query goes first because it carries most of the score.
    const free = await freeCorroboration(site);
    // The free tier costs nothing to run: no API keys, no per-scan billing. Asking
    // the engines directly is the better measurement, but it is a paid call, so it
    // belongs to the deep audit that a booked prospect gets.
    const runs = [];
    let usedEngines = [];
    for (const q of (paid ? qset : [])) {
      const r = await runCitationFinder(q.query, bare);
      if (!r.error && Array.isArray(r.engines) && r.engines.length) usedEngines = r.engines;
      if (!r.error) runs.push({ stage: q.stage, query: q.query, sources: r.total, named: r.inCount,
        answerNamed: !!r.namedInAnswer, unknown: r.unknownCount || 0,
        // linkedCitation/proseMention/status are the cited-vs-mentioned split for
        // THIS query: did the engine actually link the business, or only name it
        // with nothing to click. Kept separate from `named`/`answerNamed` above,
        // which feed the existing off-site score and should not shift meaning.
        linkedCitation: !!r.linkedCitation, proseMention: !!r.proseMention, status: r.status,
        // The sentence the engine actually produced. Reading a prospect the line
        // where a rival gets recommended and they do not is the whole argument,
        // and throwing it away left the report showing only a count.
        answer: String(r.answer || "").slice(0, 600),
        cited: r.sources.slice(0, 8).map(x => ({ host: x.host, you: x.appearsYou === true })) });
      await new Promise(z => setTimeout(z, 1500));
    }
    const rec = runs.length
      ? { total: runs.reduce((a, x) => a + x.sources, 0), inCount: runs.reduce((a, x) => a + x.named, 0),
          sources: runs[0].cited.map(c => ({ host: c.host, appearsYou: c.you })), engines: usedEngines.length ? usedEngines : ["Perplexity"], error: null }
      : { error: "all queries failed", total: 0, inCount: 0, sources: [], engines: [] };
    const ident = { total: 0, inCount: 0, answer: "", engines: [], skipped: true };
    const answer = (!ident.error && ident.answer) || "";
    const v = {
      free,
      runs,
      queriesRun: runs.length,
      // Cited means either the engine named you in the answer, or a source it
      // leaned on does. Only counting the latter was reporting 0 for businesses
      // the engines were describing by name. This feeds the off-site score below
      // and stays as-is; it is deliberately looser than "linked citation."
      queriesCited: runs.filter(r => r.named > 0 || r.answerNamed).length,
      // The genuinely new metric: of the queries where AI knew about this business
      // at all (named it OR linked it), what share actually got the link. This is
      // what separates "AI doesn't know you" from "AI knows you but won't link
      // you" — two different problems with two different fixes, previously
      // indistinguishable because linkedCitation/proseMention were computed and
      // discarded on every single call.
      queriesLinkedCited: runs.filter(r => r.linkedCitation).length,
      queriesMentionedOnly: runs.filter(r => r.proseMention).length,
      query: (qset[0] && qset[0].query) || null,
      // unbranded: asked for the best in the category, was this business cited?
      buyerSources: rec.error ? 0 : rec.total,
      buyerCited: rec.error ? 0 : rec.inCount,
      // branded: asked about them by name, does the engine know them and do
      // independent sources confirm it?
      brandSources: ident.error ? 0 : ident.total,
      brandMentions: ident.error ? 0 : ident.inCount,
      recognised: answer.toLowerCase().includes(bare.split(".")[0].toLowerCase()),
      cited: rec.error ? [] : rec.sources.slice(0, 8).map(x => ({ host: x.host, you: !!x.appearsYou })),
      engines: [...new Set([...(ident.engines || []), ...(rec.engines || [])])],
      ok: !rec.error || !ident.error,
    };
    {
      const linked = runs.filter(r => r.linkedCitation).length;
      const mentioned = runs.filter(r => r.proseMention).length;
      const denom = linked + mentioned;
      // null, not 0, when AI never knew about the business at all: a 0% conversion
      // rate reads as "gets mentioned but never linked," which is a different and
      // better problem than "absent everywhere."
      v.citationConversionRate = denom > 0 ? Math.round((linked / denom) * 100) : null;
    }
    CITE_CACHE.set(key, { at: Date.now(), v });
    return Object.assign({}, v, { measuredAt: Date.now(), fromCache: false });
  } catch (e) { return null; }
};

// ---- Instant scan: score a site from cheap signals only (no LLM calls) ----
const BOT_UAS = {
  GPTBot: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.1; +https://openai.com/gptbot",
  ClaudeBot: "Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
  PerplexityBot: "Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
};
const CHALLENGE_RX = /just a moment|checking your browser|cf-browser-verification|enable javascript and cookies|attention required|captcha|are you a robot|access denied|request blocked/i;

const visibleWords = (html) => {
  const t = String(html || "")
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ");
  return t.split(/\s+/).filter(w => w.length > 1).length;
};

// robots.txt: honour Allow, wildcards, and the * group properly
const robotsBlocks = (robotsText, ua) => {
  const lines = String(robotsText || "").split(/\r?\n/).map(l => l.replace(/#.*$/, "").trim()).filter(Boolean);
  let groups = [], cur = null;
  for (const l of lines) {
    const m = l.match(/^([a-z-]+)\s*:\s*(.*)$/i); if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === "user-agent") {
      if (!cur || cur.rules.length) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(v.toLowerCase());
    } else if (cur && (k === "disallow" || k === "allow")) cur.rules.push({ allow: k === "allow", path: v });
  }
  const pick = groups.find(g => g.agents.includes(ua.toLowerCase())) || groups.find(g => g.agents.includes("*"));
  if (!pick) return false;
  const root = pick.rules.filter(r => r.path === "/" || r.path === "");
  const disallowRoot = root.some(r => !r.allow && r.path === "/");
  const allowRoot = pick.rules.some(r => r.allow && (r.path === "/" || r.path === ""));
  return disallowRoot && !allowRoot;
};

// ---- Content substance: does the site answer buyer PAINS, or describe itself? ----
// The format checks below (question headings, FAQ schema) tell you a page COULD be
// quoted. They do not tell you it answers anything a buyer actually asks. A site can
// be perfectly structured and still be forty pages about itself, which is the most
// common reason a well-built site never gets cited: engines answer pain-shaped
// questions from pain-shaped pages, and there is nothing to reach for.
//
// We classify from URL slugs in the sitemap we have already fetched, so this costs
// no extra requests. Slugs are unusually honest: /why-isnt-my-site-ranking is a
// different promise from /pricing, and no amount of markup changes that.
const PAIN_RX = [
  /\bwhy (is|isnt|is not|am|are|arent|are not|cant|can t|cannot|wont|will not|does|doesnt|does not|do|dont|no|nobody|nothing)\b/,
  /\b(not|isnt|arent|never|stopped) (showing|shown|ranking|appearing|working|getting|converting|found|indexed|cited|recommended)\b/,
  /\bhow (do|to) (i|we|you) (fix|stop|get|know|tell|find|check|see|avoid)\b/,
  /\bhow to (fix|stop|get|know|tell|find|check|see|avoid|prevent|recover|handle|deal)\b/,
  /\bwhat to do (when|if)\b/,
  /\b(problem|problems|mistake|mistakes|struggling|losing|failing|failed|stuck|troubleshoot|wrong|broken|dropping|declining|invisible|blocked|blocking|ignored|missing)\b/,
  /\bmy (business|site|website|company|firm|store|brand|traffic|listing|listings|rankings|team|content)\b/,
  /\b(competitor|competitors|competition)\b/,
  /\bno (clicks|traffic|leads|calls|customers|results|visibility)\b/,
];
const PRODUCT_RX = [
  /\b(pricing|prices|plans|packages|features|solutions|our team|about us|contact us|careers|portfolio|testimonials|book a demo|get started|sign up|log in|login)\b/,
  /^(about|team|contact|pricing|plans|services|service|work|clients|home|index|blog|news|privacy|terms|legal|faq|shop|store|cart|account)$/,
];

// pain | product | other. "other" is neutral, not bad: a study or a guide that does
// not use pain phrasing still earns its points through the answer-shape checks.
const classifyPageIntent = (u) => {
  let path = "";
  try { path = decodeURIComponent(new URL(u).pathname); } catch (e) { path = String(u || ""); }
  const slug = path.replace(/\.(html?|php|aspx?)$/i, "").replace(/[\/\-_+]+/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
  if (!slug) return "other";                       // homepage
  if (PAIN_RX.some(r => r.test(slug))) return "pain";
  if (PRODUCT_RX.some(r => r.test(slug))) return "product";
  return "other";
};

const scoreSnapshot = async (site, cite = null) => {
  const [robots, browser, llms, sitemap] = await Promise.all([
    fetchWithTimeout(site.origin + "/robots.txt"),
    fetchWithTimeout(site.url),
    fetchWithTimeout(site.origin + "/llms.txt"),
    fetchWithTimeout(site.origin + "/sitemap.xml", {}, 5000),
  ]);
  // every major bot, not just GPTBot
  const botNames = Object.keys(BOT_UAS);
  const botRes = await Promise.all(botNames.map(n =>
    fetchWithTimeout(site.url, { headers: { "User-Agent": BOT_UAS[n] } }, 9000)));

  const robotsText = robots.text || "";
  const browserOk = browser.ok && !CHALLENGE_RX.test((browser.text || "").slice(0, 4000));
  const browserWords = visibleWords(browser.text);

  const bots = {};
  botNames.forEach((n, i) => {
    const r = botRes[i];
    const challenged = CHALLENGE_RX.test((r.text || "").slice(0, 4000));
    const words = visibleWords(r.text);
    const robotsBlocked = robotsBlocks(robotsText, n);
    // "served" means: 200, not a challenge page, and got a real amount of text
    const served = r.ok && !challenged && words >= Math.max(40, browserWords * 0.25);
    bots[n] = { status: r.status, words, challenged, robotsBlocked, served };
  });
  const blockedBots = botNames.filter(n => !bots[n].served || bots[n].robotsBlocked);
  const starBlocked = robotsBlocks(robotsText, "*");

  // JS-rendering gap: browser sees far more than the bot does
  const botBest = Math.max(...botNames.map(n => bots[n].words));
  const renderGap = browserOk && browserWords > 300 && botBest < browserWords * 0.4;

  // schema: must actually parse and carry a name
  let valid = 0; const types = []; const sameAs = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m; const src = browser.text || "";
  while ((m = re.exec(src)) !== null) {
    try {
      const j = JSON.parse(m[1].trim()); const arr = Array.isArray(j) ? j : (j["@graph"] || [j]);
      for (const n of arr) {
        if (!n || !n["@type"]) continue;
        types.push([].concat(n["@type"]).join("/"));
        if (n.name || n.headline) valid++;
        if (n.sameAs) [].concat(n.sameAs).forEach(u => { if (typeof u === "string" && /^https?:\/\//i.test(u)) sameAs.push(u); });
      }
    } catch (e) {}
  }
  const uniq = [...new Set(types)];
  const hasOrg = uniq.some(t => /Organization|LocalBusiness|ProfessionalService/i.test(t));
  const hasPerson = uniq.some(t => /Person/i.test(t));
  const hasAddress = /"addressLocality"|"streetAddress"/i.test(src);
  const llmsText = llms.ok ? (llms.text || "") : "";
  const llmsPresent = llmsText.length > 40;
  const llmsUseful = llmsPresent && /##|when to|use this|about/i.test(llmsText);
  const hasSitemap = sitemap.ok && /<urlset|<sitemapindex/i.test(sitemap.text || "");

  // A homepage can be wide open while /blog is refused, and scoring access from the
  // front door alone is how an audit tells someone 20/20 while half their site is
  // invisible. Two extra pages, spread through the sitemap, no API cost.
  const smLocs = [...String(sitemap.text || "").matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map(x => x[1])
    .filter(u => { try { return new URL(u).host.replace(/^www\./, "") === site.host.replace(/^www\./, ""); } catch (e) { return false; } })
    .filter(u => u.replace(/\/$/, "") !== site.url.replace(/\/$/, ""));
  const sample = smLocs.length
    ? [smLocs[Math.floor(smLocs.length * 0.35)], smLocs[Math.floor(smLocs.length * 0.75)]].filter(Boolean)
    : [];
  const deepPages = sample.length
    ? await Promise.all([...new Set(sample)].map(async (u) => {
        const get = (ms) => fetchWithTimeout(u, { headers: { "User-Agent": BOT_UAS.GPTBot } }, ms);
        let r = await get(20000);
        // status 0 means WE failed - timeout, DNS, aborted - not that they refused.
        // Retry once, then give up and say we do not know rather than calling it a block.
        if (r.status === 0) r = await get(25000);
        const w = (String(r.text || "").replace(/<[^>]+>/g, " ").match(/\S+/g) || []).length;
        const challenged = CHALLENGE_RX.test(r.text || "");
        // 404/410 mean the page is gone, which is a sitemap hygiene problem, not an
        // AI block. Only an access refusal counts against the crawler-access pillar.
        const refused = [401, 403, 429, 451].includes(r.status) || challenged;
        const unknown = r.status === 0;
        return { url: u, status: r.status, words: w,
                 served: r.ok && !challenged && w > 40, refused, unknown };
      }))
    : [];
  // Only an explicit refusal counts against the score. Our own timeouts never do.
  const deepBlocked = deepPages.filter(x => x.refused);
  const deepUnknown = deepPages.filter(x => x.unknown);
  const hasCanonical = /<link[^>]+rel=["']canonical["']/i.test(src);

  // ---- Problem-space coverage ----
  // Reuses the sitemap already in hand. Falls back to same-host links on the
  // homepage so a site without a sitemap is still measured rather than assumed.
  let intentPool = smLocs.slice(0, 300);
  if (intentPool.length < 5) {
    const hrefs = [...src.matchAll(/<a[^>]+href=["']([^"'#\s]+)["']/gi)].map(x => x[1]);
    intentPool = [...new Set(hrefs.map(h => { try { return new URL(h, site.url).href.split("#")[0]; } catch (e) { return null; } })
      .filter(u => { try { return u && new URL(u).host.replace(/^www\./, "") === site.host.replace(/^www\./, ""); } catch (e) { return false; } }))]
      .filter(u => u.replace(/\/$/, "") !== site.url.replace(/\/$/, ""))
      .slice(0, 120);
  }
  const intent = { pain: 0, product: 0, other: 0 };
  intentPool.forEach(u => { intent[classifyPageIntent(u)]++; });
  const painPages = intent.pain;
  // Denominator excludes product pages on purpose: the question is what share of the
  // pages that could answer something actually answer a problem.
  const answerablePages = intent.pain + intent.other;
  const painShare = answerablePages > 0 ? painPages / answerablePages : 0;
  const painSampled = intentPool.length;

  // Freshness. Engines lean hard on recently-updated sources, and most sites that
  // score well on the other pillars turn out to be three years stale. All of this
  // comes from bytes we already fetched, so it costs nothing.
  const now = Date.now();
  const dates = [];
  const pushDate = (d) => { const t = Date.parse(d); if (Number.isFinite(t) && t <= now + 864e5) dates.push(t); };
  ((sitemap.text || "").match(/<lastmod>([^<]+)<\/lastmod>/gi) || [])
    .slice(0, 400).forEach(m => pushDate(m.replace(/<\/?lastmod>/gi, "")));
  ((src.match(/"(?:datePublished|dateModified)"\s*:\s*"([^"]{8,40})"/gi) || []))
    .forEach(m => pushDate((m.match(/"([^"]{8,40})"\s*$/) || [])[1] || ""));
  ((src.match(/<(?:time|meta)[^>]+(?:datetime|content)=["']((?:19|20)\d\d-\d\d-\d\d[^"']*)["']/gi) || []))
    .forEach(m => pushDate((m.match(/["']((?:19|20)\d\d-\d\d-\d\d[^"']*)["']/) || [])[1] || ""));
  const newest = dates.length ? Math.max(...dates) : null;
  const daysSince = newest ? Math.round((now - newest) / 864e5) : null;
  const sitemapUrls = ((sitemap.text || "").match(/<loc>/gi) || []).length;
  const metaDesc = (src.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{1,400})["']/i) || [])[1] || "";
  const hasMetaDesc = metaDesc.trim().length >= 50;
  const hasTitle = /<title[^>]*>\s*\S[\s\S]{4,}?<\/title>/i.test(src);
  // Content citability: is any of this shaped like an answer, rather than just long?
  const headings = (src.match(/<h[23][^>]*>([\s\S]{3,160}?)<\/h[23]>/gi) || []);
  const questionHeads = headings.filter(h => /\?|^\s*<h[23][^>]*>\s*(how|what|why|when|where|who|can|does|is|do)\b/i.test(h)).length;
  const answerShaped = questionHeads >= 2 || uniq.some(t => /FAQPage|QAPage|HowTo/i.test(t));

  // Off-site: the schema declares external identities. Do they actually exist and name you?
  const brandToken = site.host.replace(/^www\./, "").split(".")[0].replace(/[^a-z0-9]/gi, "").toLowerCase();
  const profiles = [...new Set(sameAs)].slice(0, 4);
  let verifiedProfiles = 0;
  if (profiles.length) {
    const checks = await Promise.all(profiles.map(u => fetchWithTimeout(u, {}, 6000).catch(() => ({ ok: false, text: "" }))));
    verifiedProfiles = checks.filter((c, i) => {
      if (!c || !c.ok) return false;
      const body = (c.text || "").toLowerCase();
      // Many profile hosts refuse bots outright; a 2xx that names the brand is the only thing we count.
      return brandToken.length > 2 && body.includes(brandToken);
    }).length;
  }

  // ---- scoring: six weighted pillars summing to 100. Equal weights implied that
  // a canonical tag matters as much as being cited, which is not true. Off-site
  // carries the most because it is the only pillar that predicts citation. ----
  // access 20 · entity 15 · content 15 · off-site 30 · freshness 10 · technical 10
  let pAccess = 20;
  if (starBlocked) pAccess = 0;
  else if (blockedBots.length === botNames.length) pAccess = 2;
  else if (blockedBots.length) pAccess = Math.max(5, 20 - blockedBots.length * 6);
  // Deeper pages refused while the homepage is served is a genuine partial block,
  // and it is invisible to any audit that only looks at "/".
  if (pAccess > 2 && deepBlocked.length) pAccess = Math.max(4, pAccess - deepBlocked.length * 7);

  let pEntity = 0;                                   // out of 15
  if (valid > 0) pEntity += 4;
  if (hasOrg) pEntity += 4;
  if (hasPerson) pEntity += 2;
  if (hasAddress) pEntity += 2;
  if (verifiedProfiles >= 2) pEntity += 3; else if (verifiedProfiles === 1) pEntity += 1;

  // Problem-space coverage, 5 of the 15 content points. Length and answer-shape were
  // previously the whole pillar, which meant a long, well-marked-up page about your
  // own services scored the same as a page answering the question a buyer typed.
  // Those two sites do not get cited at the same rate, so they should not score alike.
  let pPain = 0;
  if (painPages >= 8) pPain = 5;
  else if (painPages >= 4) pPain = 4;
  else if (painPages >= 2) pPain = 2;
  else if (painPages >= 1) pPain = 1;
  // A small site that is mostly problem-first beats a large one with a token FAQ.
  if (pPain > 0 && pPain < 5 && painShare >= 0.2) pPain = Math.min(5, pPain + 1);

  let pContent = 0;                                  // out of 15
  // Volume still counts, but less than it did. A longer page about yourself is not
  // a more citable page, so points moved from raw length onto what the pages answer.
  if (botBest >= 1200) pContent += 4; else if (botBest >= 600) pContent += 3;
  else if (botBest >= 250) pContent += 2; else if (botBest >= 60) pContent += 1;
  if (answerShaped) pContent += 4;
  if (headings.length >= 3) pContent += 1;
  if (!renderGap && botBest >= 250) pContent += 1;
  pContent += pPain;
  pContent = Math.min(15, pContent);

  // Off-site is scored on whether the engines actually cite this business, not on
  // whether it links to its own profiles. Unbranded discovery carries most of the
  // weight: that is where new customers come from.
  let pOffsite = 0;                                  // out of 30, the heaviest pillar
  let offsiteMeasured = false;
  if (cite && cite.ok) {
    offsiteMeasured = true;
    // Scored on unbranded discovery alone. Being describable when someone already
    // knows your name does not win you a customer; being in the sources an engine
    // cites when they do not is the entire game. Brand recognition is reported as
    // context but no longer earns points, so the pillar still reaches 30 without
    // paying for a second query on every scan.
    const fr = cite.free || {};
    // Free evidence, worth up to 30 on its own so the free tier is a real score
    // rather than a teaser: these are the sources answer engines lean on hardest.
    if (fr.wikipedia) pOffsite += 8;                      // an article is the strongest signal there is
    else if (fr.wikidata) pOffsite += 4;                  // entity resolves, no article yet
    if (fr.wikiLinks >= 3) pOffsite += 5; else if (fr.wikiLinks >= 1) pOffsite += 3;
    if (fr.news >= 3) pOffsite += 6; else if (fr.news >= 1) pOffsite += 3;
    if (fr.reddit >= 3) pOffsite += 4; else if (fr.reddit >= 1) pOffsite += 2;
    if (fr.hn >= 2) pOffsite += 2; else if (fr.hn >= 1) pOffsite += 1;
    if (verifiedProfiles >= 2) pOffsite += 5; else if (verifiedProfiles === 1) pOffsite += 2;

    // Paid ground truth, only present on the deep audit: asking the engines directly
    // beats every proxy, so when we have it, it replaces half the free estimate.
    const ran = cite.queriesRun || 0, hit = cite.queriesCited || 0;
    if (ran > 0) pOffsite = Math.round(pOffsite * 0.5) + Math.round(15 * (hit / ran));

    pOffsite = Math.min(30, pOffsite);
  } else if (cite && cite.free && (cite.free.checked || []).length >= 3) {
    // The paid query failed but the free signals answered. Score what we have and
    // cap it, rather than pretending we measured the whole pillar.
    offsiteMeasured = true;
    const fr = cite.free;
    if (fr.wikipedia) pOffsite += 5; else if (fr.wikidata) pOffsite += 3;
    if (fr.news >= 3) pOffsite += 4; else if (fr.news >= 1) pOffsite += 2;
    if (fr.reddit >= 3) pOffsite += 2; else if (fr.reddit >= 1) pOffsite += 1;
    if (verifiedProfiles >= 2) pOffsite += 3; else if (verifiedProfiles === 1) pOffsite += 1;
    pOffsite = Math.min(14, pOffsite);
  } else {
    // Nothing answered at all. Say so instead of inventing a low score.
    pOffsite = 0;
  }

  let pFresh = 0;                                    // out of 10
  if (daysSince != null) {
    if (daysSince <= 30) pFresh += 6; else if (daysSince <= 90) pFresh += 5;
    else if (daysSince <= 180) pFresh += 3; else if (daysSince <= 365) pFresh += 1;
  }
  if (sitemapUrls >= 25) pFresh += 2; else if (sitemapUrls >= 8) pFresh += 1;
  if (dates.length >= 5) pFresh += 2; else if (dates.length >= 1) pFresh += 1;
  pFresh = Math.min(10, pFresh);

  let pTechnical = 0;                                // out of 10
  if (hasSitemap) pTechnical += 3;
  if (hasCanonical) pTechnical += 2;
  if (hasMetaDesc) pTechnical += 2;
  if (hasTitle) pTechnical += 1;
  if (llmsPresent) pTechnical += 1;
  if (llmsUseful) pTechnical += 1;

  // Names kept for the three pillars the scan explains on screen.
  const access = pAccess, identity = pEntity, content = pContent;

  // If a normal browser is ALSO refused, we are the ones being blocked (datacenter IP, geo, WAF).
  // That is not an AI-visibility finding and must not be scored as one.
  const allBotsRefused = botNames.every(n => !bots[n].served);
  const inconclusive = !browserOk && allBotsRefused && !starBlocked;

  const total = inconclusive ? null
    : Math.max(0, Math.min(100, Math.round(pAccess + pEntity + pContent + pOffsite + pFresh + pTechnical)));
  const scoredOutOf = inconclusive ? null : (offsiteMeasured ? 100 : 70);
  // Grade on the scale we actually scored against, so a 62/70 is not read as a 62/100.
  const pct = inconclusive ? null : Math.round((total / scoredOutOf) * 100);
  const grade = inconclusive ? "?" : (pct >= 85 ? "A" : pct >= 70 ? "B" : pct >= 55 ? "C" : pct >= 40 ? "D" : "F");

  return { host: site.host, total, grade, inconclusive,
    inconclusiveReason: inconclusive ? "This site refused our request no matter who we said we were, including a normal browser. That usually means it blocks datacenter traffic, so we cannot tell what it does with AI crawlers from here." : null,
    access, identity, content,
    scoredOutOf, pct,
    pillars: { access: pAccess, entity: pEntity, content: pContent, offsite: pOffsite, freshness: pFresh, technical: pTechnical },
    pillarMax: { access: 20, entity: 15, content: 15, offsite: 30, freshness: 10, technical: 10 },
    daysSinceUpdate: daysSince, datedItems: dates.length, sitemapUrls,
    pagesTested: 1 + deepPages.length, pagesBlocked: deepBlocked.length,
    pagesUnknown: deepUnknown.length,
    deepPages: deepPages.map(x => ({ url: x.url, served: x.served, refused: x.refused,
                                     unknown: x.unknown, status: x.status, words: x.words })),
    hasCanonical, hasMetaDesc, hasTitle, answerShaped, questionHeads,
    // Problem-space coverage: the share of answerable pages that answer a buyer's
    // problem rather than describe the business. Drives 5 of the 15 content points.
    painPages, painShare: Math.round(painShare * 100) / 100, painSampled,
    pageIntent: intent, painPoints: pPain,
    painExamples: intentPool.filter(u => classifyPageIntent(u) === "pain").slice(0, 5),
    profilesDeclared: profiles.length, profilesVerified: verifiedProfiles, sameAs: profiles,
    offsiteMeasured, citation: cite || null,
    corroboration: cite && cite.free ? cite.free : null,
    starBlocked, named: blockedBots, botBlocked: blockedBots.length > 0 && browserOk,
    bots, browserWords, words: botBest, renderGap,
    uniq, validSchema: valid, hasOrg, hasPerson, hasAddress,
    llmsPresent, llmsUseful, hasSitemap, reachable: browserOk || botBest > 0 };
};

const esc = (v) => String(v == null ? "" : v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");

const triggerFullAudit = async (payload) => {
  const r = await fetchWithTimeout(N8N_WEBHOOK_URL, { method: "POST", headers: { "Content-Type": "application/json", "x-audit-source": "specularis-mcp" }, body: JSON.stringify(payload) }, 12000);
  return r.ok;
};

// ---- AI Citation Source Finder helpers ----
const classifySource = (url) => {
  const h = (String(url).match(/^https?:\/\/([^\/]+)/i)?.[1] || "").toLowerCase().replace(/^www\./, "");
  if (/reddit\.com/.test(h)) return "Reddit thread";
  if (/youtube\.com|youtu\.be/.test(h)) return "YouTube video";
  if (/quora\.com/.test(h)) return "Q&A platform (Quora)";
  if (/(wikipedia|wikidata)\.org/.test(h)) return "Knowledge base";
  if (/(yelp|expertise|fastexpert|homelight|effectiveagents|thumbtack|angi|clutch|g2|capterra|trustpilot|bbb|zillow|realtor|avvo|justia|findlaw|nolo|houzz|tripadvisor|glassdoor)\./.test(h)) return "Directory / review platform";
  if (/(medium|substack|linkedin|forbes|inc|entrepreneur)\.com/.test(h)) return "Publishing / press platform";
  return "Website / blog";
};

const callPerplexity = async (query) => {
  if (!PERPLEXITY_API_KEY) return null;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 25000);
  try {
    const r = await fetch("https://api.perplexity.ai/chat/completions", {
      method: "POST", signal: ctrl.signal,
      headers: { "Authorization": "Bearer " + PERPLEXITY_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ model: "sonar", messages: [{ role: "user", content: query }] }),
    });
    if (!r.ok) return { error: "perplexity " + r.status };
    return await r.json();
  } catch (e) { return { error: "perplexity fetch failed" }; }
  finally { clearTimeout(t); }
};

// Ask Claude the same buyer query WITH web search on, so it returns the sources
// it actually pulled its answer from — the Claude-side view of "where AI cites."
const callClaude = async (query) => {
  if (!ANTHROPIC_API_KEY) return null;
  const ctrl = new AbortController();
  // 80s, not 45s: a web-search call measured 28-59s in direct tests (2026-10-02), and the
  // old 45s abort silently dropped Claude from ~70% of citation-finder results.
  // 2026-10-20: 80s is still not enough. A direct call with this exact body ran past 120s
  // without returning, which is why Claude keeps vanishing from `engines` on the heavier
  // agency-ranking queries. Raised to 180s and made tunable, so the next time this moves
  // it is a Railway variable rather than a redeploy.
  const t = setTimeout(() => ctrl.abort(), CLAUDE_TIMEOUT_MS);
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: ctrl.signal,
      headers: {
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        // Sonnet, not Opus: this is a web-search lookup with a short answer, and
        // it runs on every scan. Opus here was roughly five times the cost for no
        // gain in what we actually use, which is the list of cited sources.
        model: "claude-sonnet-5",
        max_tokens: 2048, // 1024 truncated one of three direct test answers (stop_reason=max_tokens)
        messages: [{ role: "user", content: query }],
        // max_uses:1, not 3 — web searches are billed per search (~1c each) regardless
        // of model, and 40 queries x 3 searches was the single biggest cost per scan.
        // One search returns the same results page we read the cited sources from.
        tools: [{ type: "web_search_20260209", name: "web_search", max_uses: 1 }],
      }),
    });
    if (!r.ok) return { error: "claude " + r.status };
    return await r.json();
  } catch (e) { return { error: "claude fetch failed" }; }
  finally { clearTimeout(t); }
};

// Pull cited sources out of a Claude Messages response: prefer the citations
// attached to the answer text (what Claude actually referenced), and fall back
// to the raw web_search results it retrieved.
// Claude's response conflates two different things: a page it actually cited in the
// text (block.citations, attached to a claim it made) and a page it merely retrieved
// while searching (web_search_tool_result) but never wove into the answer. Only the
// first is a real citation. Tagging `kind` here is what lets runCitationFinder later
// tell "AI linked you" apart from "AI's search just happened to touch your domain."
const extractClaudeSources = (data) => {
  const out = [];
  const content = Array.isArray(data?.content) ? data.content : [];
  for (const block of content) {
    if (block?.type === "text" && Array.isArray(block.citations)) {
      for (const c of block.citations) if (c?.url) out.push({ url: c.url, title: c.title || "", kind: "citation" });
    }
    if (block?.type === "web_search_tool_result" && Array.isArray(block.content)) {
      for (const s of block.content) if (s?.type === "web_search_result" && s.url) out.push({ url: s.url, title: s.title || "", kind: "retrieved" });
    }
  }
  return out;
};

// Ask Gemini the same buyer query with Google Search grounding on.
const callGemini = async (query) => {
  if (!GEMINI_API_KEY) return null;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 30000);
  try {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=" + GEMINI_API_KEY, {
      method: "POST", signal: ctrl.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: query }] }], tools: [{ google_search: {} }] }),
    });
    if (!r.ok) return { error: "gemini " + r.status };
    return await r.json();
  } catch (e) { return { error: "gemini fetch failed" }; }
  finally { clearTimeout(t); }
};

// Gemini's groundingChunks expose the citing DOMAIN (web.title), not a full source URL —
// synthesize https://<domain> so downstream host-based dedup and fetch checks work the
// same way they do for Perplexity/Claude/ChatGPT's real URLs.
const extractGeminiSources = (data) => {
  const cand = (data?.candidates || [])[0] || {};
  const chunks = (cand.groundingMetadata && cand.groundingMetadata.groundingChunks) || [];
  const out = [];
  for (const c of chunks) {
    const title = c?.web?.title;
    if (!title) continue;
    const url = /^https?:\/\//i.test(title) ? title : "https://" + title;
    out.push({ url, title, kind: "citation" });
  }
  return out;
};

// Ask ChatGPT the same buyer query with web search on.
const callChatGPT = async (query) => {
  if (!OPENAI_API_KEY) return null;
  const ctrl = new AbortController();
  // 80s, not 30s: web-search calls on gpt-5-mini measured 17-43s in direct tests (2026-10-20),
  // so the old 30s abort silently dropped ChatGPT from about half of citation-finder results.
  const t = setTimeout(() => ctrl.abort(), 80000);
  try {
    const r = await fetch("https://api.openai.com/v1/responses", {
      method: "POST", signal: ctrl.signal,
      headers: { "Authorization": "Bearer " + OPENAI_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ model: OPENAI_MODEL, input: query, tools: [{ type: "web_search" }] }),
    });
    if (!r.ok) return { error: "chatgpt " + r.status };
    return await r.json();
  } catch (e) { return { error: "chatgpt fetch failed" }; }
  finally { clearTimeout(t); }
};

const extractChatGPTSources = (data) => {
  const msg = (data?.output || []).find((o) => o?.type === "message") || {};
  const content = Array.isArray(msg.content) ? msg.content : [];
  const out = [];
  for (const c of content) {
    for (const a of (c?.annotations || [])) {
      if (a?.type === "url_citation" && a.url) out.push({ url: a.url, title: a.title || "", kind: "citation" });
    }
  }
  return out;
};

// ---- rate limiting (in-memory; single Railway instance) ----
const RL = { perIp: new Map(), day: { count: 0, resetAt: 0 } };
const rateLimitFinder = (ip) => {
  const now = Date.now();
  if (now > RL.day.resetAt) { RL.day.count = 0; RL.day.resetAt = now + 24 * 60 * 60 * 1000; }
  if (RL.day.count >= FINDER_DAY_MAX) return { ok: false, reason: "daily" };
  if (RL.perIp.size > 5000) { for (const [k, v] of RL.perIp) if (now > v.resetAt) RL.perIp.delete(k); } // prune
  let e = RL.perIp.get(ip);
  if (!e || now > e.resetAt) { e = { count: 0, resetAt: now + FINDER_IP_WINDOW_MS }; RL.perIp.set(ip, e); }
  if (e.count >= FINDER_IP_MAX) return { ok: false, reason: "ip" };
  e.count++; RL.day.count++;
  return { ok: true };
};

// ---- Notion lead logging (no-op until NOTION_TOKEN + NOTION_LEADS_DB are set) ----
const logLeadToNotion = async (lead) => {
  if (!NOTION_TOKEN || !NOTION_LEADS_DB) return;
  const t = (s) => [{ text: { content: String(s || "").slice(0, 1900) } }];
  try {
    await fetch("https://api.notion.com/v1/pages", {
      method: "POST",
      headers: { "Authorization": "Bearer " + NOTION_TOKEN, "Notion-Version": "2022-06-28", "Content-Type": "application/json" },
      body: JSON.stringify({
        parent: { database_id: NOTION_LEADS_DB },
        properties: {
          "Email": { title: t(lead.email) },
          "Website": { rich_text: t(lead.domain) },
          "Query": { rich_text: t(lead.query) },
          "Result": { rich_text: t(lead.inCount != null ? lead.inCount + " / " + lead.total : "") },
          "Source": { select: { name: "AI Citation Finder" } },
        },
      }),
    });
  } catch (e) { /* non-blocking — never break the response over lead logging */ }
};

// shared global daily cap for the MCP tool (draws the same budget as the web tool)
const mcpAllow = () => {
  const now = Date.now();
  if (now > RL.day.resetAt) { RL.day.count = 0; RL.day.resetAt = now + 24 * 60 * 60 * 1000; }
  if (RL.day.count >= FINDER_DAY_MAX) return false;
  RL.day.count++; return true;
};

// Core of the citation finder — used by both the web endpoint and the MCP tool.
// Queries Perplexity + Claude, merges cited sources, and checks whether `domain` appears in each.

// Derive a buyer-intent query from the site itself (cheap: no LLM, reads the page)
const inferBuyerQuery = async (site) => {
  const home = await fetchWithTimeout(site.url);
  const h = home.text || "";
  const title = (h.match(/<title[^>]*>([^<]{3,140})<\/title>/i)?.[1] || "").trim();
  const desc  = (h.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{10,240})/i)?.[1] || "").trim();
  let city = "";
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(h)) !== null) {
    try {
      const j = JSON.parse(m[1]); const arr = Array.isArray(j) ? j : (j["@graph"] || [j]);
      for (const n of arr) { const a = (n && n.address) || {}; if (a.addressLocality) { city = a.addressLocality; break; } }
    } catch (e) {}
  }

  // A category is a noun phrase. Anything that opens with a question word, carries
  // a "?", or runs long is a sentence the model gave us instead, and composing
  // with it yields nonsense in a document a prospect reads.
  const usableCategory = (c) => {
    const t = String(c || "").trim();
    if (t.length < 3 || t.length > 46) return false;
    if (/\?/.test(t)) return false;
    if (/^(how|what|why|when|where|who|which|should|can|do|does|is|are|will|would)\b/i.test(t)) return false;
    if (t.split(/\s+/).length > 6) return false;
    return true;
  };

  const brandTok = site.host.replace(/^www\./, "").split(".")[0].toLowerCase();
  const clean = (t) => {
    let q = String(t || "").trim().replace(/^["'\s]+|["'\s.]+$/g, "").split("\n")[0];
    if (q.toLowerCase().includes(brandTok)) {
      q = q.replace(new RegExp(brandTok + "[a-z]*", "ig"), "").replace(/\s{2,}/g, " ")
           .replace(/\s+(is|are|was)\s+(a|an|the)\s+/i, " ").trim().replace(/^[,\-\s]+|[,\-\s]+$/g, "");
    }
    return (q.length > 12 && q.length < 130 && !q.toLowerCase().includes(brandTok)) ? q : "";
  };

  // Deliberately NOT Perplexity: it is the scarce, rate-limited resource doing the
  // actual citation work, and spending a call there to write a question is what
  // pushed it into 429s. Claude is cheap for this, and the fallback below is real.
  if (false && PERPLEXITY_API_KEY) {
    try {
      const ask = "Title: " + title + "\nDescription: " + desc + (city ? "\nCity: " + city : "") +
        "\n\nWrite the ONE question a customer would ask an AI assistant to find a business like this, " +
        "without knowing the company exists. Use the category and location, never the brand name. " +
        "Reply with the question only, under 90 characters.";
      const pr = await callPerplexity(ask);
      const t = pr && !pr.error ? (pr.choices?.[0]?.message?.content || "") : "";
      const q = clean(t);
      if (q) return { query: q, title, city, via: "perplexity" };
    } catch (e) {}
  }

  // Ask Claude for one buyer-intent query. It is one short call and far better than string slicing.
  if (ANTHROPIC_API_KEY) {
    // Ask for the CATEGORY, not a question. Every buyer query is composed from it
    // downstream, and a question here cannot be composed with - it produced
    // "who are the best How do I get my business cited by AI search engines in Miami".
    const prompt = "A business has this homepage.\n\nTitle: " + title + "\nDescription: " + desc +
      (city ? "\nCity: " + city : "") +
      "\n\nName the CATEGORY of business this is, as a short plural noun phrase a customer would " +
      "use when searching, without the brand name and without a location. " +
      "Examples: real estate agents. personal injury lawyers. pop-up retail agencies. " +
      "Reply with the noun phrase only. No question, no verb, no preamble, under 40 characters.";
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
        // Haiku: this returns a single question under 90 characters. Opus was absurd here.
        body: JSON.stringify({ model: "claude-haiku-4-5-20251001", max_tokens: 60, messages: [{ role: "user", content: prompt }] }),
      });
      if (r.ok) {
        const j = await r.json();
        const t = (j.content || []).filter(b => b.type === "text").map(b => b.text).join(" ").trim()
          .replace(/^["'\s]+|["'\s.]+$/g, "");
        const brand = site.host.replace(/^www\./, "").split(".")[0].toLowerCase();
        // If the model slipped the brand in, cut it out rather than discarding the
        // whole answer and falling back to string-slicing, which produced things
        // like "who are the best Specularis is an AI visibility company in Miami".
        let q = t;
        if (q && q.toLowerCase().includes(brand)) {
          q = q.replace(new RegExp(brand + "[a-z]*", "ig"), "").replace(/\s{2,}/g, " ")
               .replace(/\s+(is|are|was)\s+(a|an|the)\s+/i, " ").trim()
               .replace(/^[,\-\s]+|[,\-\s]+$/g, "");
        }
        if (q && usableCategory(q) && !q.toLowerCase().includes(brand)) {
          const where = city ? " in " + city : "";
          return { query: ("who are the best " + q + where).slice(0, 140),
                   category: q, title, desc, city, via: t === q ? "claude" : "claude-debranded" };
        }
      }
    } catch (e) {}
  }

  // Deterministic fallback. Pull the category out of the copy and drop the brand,
  // rather than slicing a title and hoping. This runs whenever no model is reachable,
  // so it has to produce something a real buyer might actually type.
  const stop = /^(the|a|an|and|for|with|your|our|we|is|are|to|of|in|on|that|this|by|best|top|leading|premier)$/i;
  const text = (desc + " " + title).replace(/\s+/g, " ");
  const debranded = text.replace(new RegExp(brandTok + "[a-z]*", "ig"), " ").replace(/\s{2,}/g, " ");
  // longest run of words that reads like a category: "ai visibility agency", "real estate brokerage"
  const CATEGORY = /\b((?:[a-z][a-z&/-]{1,18}\s+){0,3}(agency|agencies|consultant|consultants|firm|company|studio|brokerage|broker|agent|agents|attorney|attorneys|lawyer|lawyers|dentist|clinic|contractor|marketing|services|service|software|platform|tool))\b/i;
  const m2 = debranded.match(CATEGORY);
  let category = m2 ? m2[1].trim() : "";
  category = category.split(/\s+/).filter(w => !stop.test(w)).join(" ").trim();
  if (category.length < 4) {
    category = debranded.split(/[|\u2013\u2014\-·,.]/).map(x => x.trim())
      .filter(x => x.length > 6 && x.length < 46 && !/^https?:/i.test(x))[0] || "";
    category = category.split(/\s+/).filter(w => !stop.test(w)).slice(0, 5).join(" ");
  }
  if (!category) category = "providers";
  // "the best AI visibility company in Miami" reads wrong; buyers type plurals.
  category = category.replace(/\b(company|agency|firm|studio|brokerage|consultancy)\b\s*$/i,
    (w) => ({ company: "companies", agency: "agencies", firm: "firms", studio: "studios",
              brokerage: "brokerages", consultancy: "consultancies" }[w.toLowerCase()] || w))
    .replace(/\b(consultant|attorney|lawyer|dentist|contractor|agent|broker|platform|tool|service)\b\s*$/i, "$1s");
  const q = ("who are the best " + category + (city ? " in " + city : "")).replace(/\s{2,}/g, " ").slice(0, 120);
  return { query: q, category, title, desc, city, via: "deterministic" };
};

// An engine writes the brand, not the URL. Matching only "specularisinc.com"
// misses every answer that actually names the business, which is the single
// signal this whole pillar exists to measure.
// "specularisinc.com" -> ["specularisinc.com", "specularisinc", "specularis"]
const brandVariants = (bare) => {
  const out = [bare];
  const root = bare.split(".")[0];
  if (root.length >= 4) out.push(root);
  // Drop a trailing corporate suffix, but only when a real name survives it,
  // so "co.com" does not degrade into a two-letter match on everything.
  const trimmed = root.replace(/(inc|llc|corp|co|group|hq|labs|agency|studio|app|io|ai)$/i, "");
  if (trimmed.length >= 5 && trimmed !== root) out.push(trimmed);
  return [...new Set(out)];
};

// Word-boundary matching: "compass" should not fire on "encompassing".
const mentionsBrand = (text, variants) => {
  const t = String(text || "");
  if (!t) return false;
  return variants.some(v =>
    new RegExp("\\b" + v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(t));
};

// ---- Founder-as-brand: personal identity matching ----
// A person is not a domain. They are spread across LinkedIn, X, a bio page, maybe
// Crunchbase, and none of those is uniquely theirs at the HOST level the way a
// business's own domain is. The bug this section fixes, reported directly from a
// call: checking a LinkedIn URL matched on "linkedin.com" alone, so it silently
// credited a stranger's profile as "you" the moment any linkedin.com URL showed up
// in the AI's sources. Two separate things had to be fixed, and they are fixed
// separately below: (1) matching the exact profile PATH, not the shared host, and
// (2) requiring the person's name to appear NEAR a disambiguating anchor (their
// company, role, or city) before a bare name mention counts, since two people
// sharing a name is far more common than two companies sharing one.

// Strip protocol/www/trailing slash/query/hash so the same profile written three
// different ways ("https://www.linkedin.com/in/x/", "linkedin.com/in/x?trk=...")
// compares equal.
const normalizeForMatch = (u) => {
  try {
    const p = new URL(/^https?:\/\//i.test(u) ? u : "https://" + u);
    const path = p.pathname.replace(/\/+$/, "");
    return (p.host.replace(/^www\./i, "") + path).toLowerCase();
  } catch (e) { return String(u || "").toLowerCase().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/+$/, ""); }
};

// A source counts as an owned personal URL only when it IS that profile page (or a
// path beneath it), never merely the same platform. This is the exact-path check
// that a bare host comparison (the old bug) skipped.
const isOwnedUrl = (sourceUrl, ownedUrls) => {
  const s = normalizeForMatch(sourceUrl);
  if (!s) return false;
  return (ownedUrls || []).some((u) => {
    const o = normalizeForMatch(u);
    return !!o && (s === o || s.startsWith(o + "/"));
  });
};

const splitSentences = (text) => String(text || "").split(/(?<=[.!?])\s+|\n+/).filter(Boolean);

// True only when the person's name appears in a sentence that also carries (in the
// same sentence or an immediate neighbor) at least one disambiguating anchor term —
// their company, role, or another fact only the right person would be described
// with. Without this, "Adev Aarons" matching anywhere in a long answer about someone
// else with the same name would silently read as a hit.
const personMentionedWithContext = (text, personVariants, contextTerms) => {
  if (!personVariants?.length) return false;
  const sentences = splitSentences(text);
  for (let i = 0; i < sentences.length; i++) {
    if (!mentionsBrand(sentences[i], personVariants)) continue;
    if (!contextTerms?.length) return true; // no anchor supplied: fall back to a plain name match
    const window = [sentences[i - 1], sentences[i], sentences[i + 1]].filter(Boolean).join(" ");
    if (mentionsBrand(window, contextTerms)) return true;
  }
  return false;
};

const runCitationFinder = async (query, domain, person = null) => {
  const site = normalizeUrl(domain);
  const bare = site ? site.host.replace(/^www\./, "") : String(domain).toLowerCase().replace(/^www\./, "");
  const q = String(query).slice(0, 300);
  // All four major answer engines, every run — this is the public-facing tool people
  // compare against what we say elsewhere ("test it yourself on our site"), so it has
  // to actually check the same four engines, not a cost-gated subset of them.
  let pplx = await callPerplexity(q);
  // A 429 is "slow down", not "no". Waiting four seconds beats telling someone
  // their off-site score could not be measured.
  const rateLimited = (x) => x && x.error && /429/.test(String(x.error));
  if (rateLimited(pplx)) {
    await new Promise(r => setTimeout(r, 4000));
    pplx = await callPerplexity(q);
    if (rateLimited(pplx)) { await new Promise(r => setTimeout(r, 8000)); pplx = await callPerplexity(q); }
  }
  const [claude, gemini, chatgpt] = await Promise.all([
    ANTHROPIC_API_KEY ? callClaude(q) : Promise.resolve(null),
    GEMINI_API_KEY ? callGemini(q) : Promise.resolve(null),
    OPENAI_API_KEY ? callChatGPT(q) : Promise.resolve(null),
  ]);
  const allFailed = [pplx, claude, gemini, chatgpt].every((x) => !x || x.error);
  if (allFailed) return { error: pplx?.error || claude?.error || gemini?.error || chatgpt?.error || "AI query failed" };

  const raw = [];
  if (pplx && !pplx.error) {
    let p = [];
    if (Array.isArray(pplx.search_results)) p = pplx.search_results.map((s) => ({ url: s.url, title: s.title || "" }));
    else if (Array.isArray(pplx.citations)) p = pplx.citations.map((u) => ({ url: u, title: "" }));
    // Perplexity's whole model is answer-grounded search: everything in search_results
    // /citations is a source it actually drew the answer from, never a discarded lead.
    // So every Perplexity source is citation-grade by construction.
    for (const c of p) raw.push({ url: c.url, title: c.title, engine: "Perplexity", kind: "citation" });
  }
  if (claude && !claude.error) for (const c of extractClaudeSources(claude)) raw.push({ url: c.url, title: c.title, engine: "Claude", kind: c.kind });
  // Gemini's cited "url" is a synthesized https://<domain> (see extractGeminiSources) —
  // domain-level evidence, so treat it as citation-grade the same way Perplexity's is.
  if (gemini && !gemini.error) for (const c of extractGeminiSources(gemini)) raw.push({ url: c.url, title: c.title, engine: "Gemini", kind: c.kind });
  if (chatgpt && !chatgpt.error) for (const c of extractChatGPTSources(chatgpt)) raw.push({ url: c.url, title: c.title, engine: "ChatGPT", kind: c.kind });

  const byHost = new Map();
  for (const c of raw) {
    if (!c.url) continue;
    const host = (String(c.url).match(/^https?:\/\/([^\/]+)/i)?.[1] || "").toLowerCase().replace(/^www\./, "");
    if (!host) continue;
    if (byHost.has(host)) {
      const ex = byHost.get(host);
      if (!ex.engines.includes(c.engine)) ex.engines.push(c.engine);
      if (!ex.title && c.title) ex.title = c.title;
      // A host earns "citation" the moment ANY engine actually cited it, even if
      // another engine only retrieved it in passing. Citation is the stronger claim.
      if (c.kind === "citation") ex.kind = "citation";
    } else if (byHost.size < 12) {
      byHost.set(host, { url: c.url, host, title: c.title, type: classifySource(c.url), engines: [c.engine], kind: c.kind });
    }
  }
  const sources = [...byHost.values()];

  // Personal identity, if this run has one. `person.urls` are exact profile pages
  // (LinkedIn, X, a bio page) — checked by path, not host, so a stranger's LinkedIn
  // profile in the source list can never be mistaken for this person's own.
  const personUrls = (person?.urls || []).filter(Boolean);
  const hasPerson = !!(person?.name && personUrls.length);
  const personVariants = hasPerson ? [person.name, ...(person.nameVariants || [])] : [];

  const variants = brandVariants(bare);
  await Promise.all(sources.map(async (s) => {
    if (s.host === bare || s.host.endsWith("." + bare)) { s.isYou = true; s.isYouVia = "business"; s.appearsYou = true; return; }
    // Checked before the host-collapsed `sources` list, not instead of it, because a
    // shared platform (linkedin.com) may have already deduped to a different
    // profile's URL by the time we get here — see the raw-level check below, which
    // is what actually drives citedVia/linkedCitation. This flag is for the visible
    // source list only: if the URL Framer kept happens to be this person's own, say so.
    if (hasPerson && isOwnedUrl(s.url, personUrls)) { s.isYou = true; s.isYouVia = "personal"; s.appearsYou = true; return; }
    const f = await fetchWithTimeout(s.url, {}, 8000);
    // A page we could not read is unknown, not a miss. Scoring a timeout as
    // "does not mention you" is the same false negative that once gave Zillow a 0.
    if (!f.ok || !f.text) { s.appearsYou = null; return; }
    s.appearsYou = mentionsBrand(f.text, variants);
  }));

  const total = sources.length;
  const inCount = sources.filter((s) => s.appearsYou === true).length;
  const unknownCount = sources.filter((s) => s.appearsYou === null).length;
  const enginesUsed = [];
  if (pplx && !pplx.error) enginesUsed.push("Perplexity");
  if (claude && !claude.error) enginesUsed.push("Claude");
  if (gemini && !gemini.error) enginesUsed.push("Gemini");
  if (chatgpt && !chatgpt.error) enginesUsed.push("ChatGPT");
  const answer = (pplx && !pplx.error && pplx.choices?.[0]?.message?.content) || "";
  // The thing a buyer would actually notice: did the engine say your name? Checked
  // against every engine's full answer text, not just Perplexity's — a name that
  // only Gemini or ChatGPT said out loud is still a real, checkable result.
  const claudeText = claude && !claude.error
    ? (claude.content || []).filter((b) => b?.type === "text").map((b) => b.text).join(" ") : "";
  const geminiText = gemini && !gemini.error
    ? (((gemini.candidates || [])[0]?.content?.parts) || []).filter((p) => p?.text).map((p) => p.text).join(" ") : "";
  const chatgptText = chatgpt && !chatgpt.error
    ? ((chatgpt.output || []).find((o) => o?.type === "message")?.content || []).filter((c) => c?.type === "output_text").map((c) => c.text).join(" ") : "";
  const fullAnswerText = [answer, claudeText, geminiText, chatgptText].join(" ");
  const namedInAnswerBusiness = mentionsBrand(fullAnswerText, variants);
  // The company name almost never collides with a stranger, so it is checked as a
  // plain mention like before. A person's name collides constantly, which is the bug
  // reported from the call — so a personal mention only counts when the name shows
  // up near a disambiguating anchor (their company, by default), not on its own.
  const namedInAnswerPersonal = hasPerson
    ? personMentionedWithContext(fullAnswerText, personVariants, person.context?.length ? person.context : variants)
    : false;
  const namedInAnswer = namedInAnswerBusiness || namedInAnswerPersonal;

  // ---- Cited vs mentioned ----
  // This is the distinction that actually matters to a buyer: being described in an
  // AI answer with nothing to click is not the same as being the linked source. A
  // "mention" earns nothing measurable. A "citation" is a page someone can land on.
  // A source's `kind` is only "citation" grade when an engine actually cited that
  // page in the text it wrote, not merely retrieved it while searching (see
  // extractClaudeSources). Perplexity sources are always citation-grade by
  // construction, so a Perplexity hit alone is enough to count as cited.
  const youSourceBusiness = sources.find(s => s.isYouVia === "business");
  const linkedCitationBusiness = !!youSourceBusiness && youSourceBusiness.kind === "citation";
  // Checked against `raw`, not `sources`: sources are deduped one-entry-per-host, so
  // if a stranger's linkedin.com URL happened to dedupe first, this person's own
  // profile URL could be sitting in `raw` without ever reaching the visible list.
  // Scoring off `raw` means the result is correct even when the display list (fixed
  // above for the common case) still shows the wrong row for an edge case.
  const linkedCitationPersonal = hasPerson
    && raw.some(c => c.kind === "citation" && isOwnedUrl(c.url, personUrls));
  const linkedCitation = linkedCitationBusiness || linkedCitationPersonal;
  const citedVia = linkedCitationPersonal ? "personal" : (linkedCitationBusiness ? "business" : null);
  const proseMention = namedInAnswer && !linkedCitation;
  const mentionedVia = !proseMention ? null
    : (namedInAnswerPersonal && !namedInAnswerBusiness ? "personal"
       : (namedInAnswerBusiness && !namedInAnswerPersonal ? "business" : "both"));
  const status = linkedCitation ? "cited" : (proseMention ? "mentioned" : "absent");

  return { query: q, domain: bare, answer: answer.slice(0, 1200), total, inCount,
    unknownCount, namedInAnswer, status, linkedCitation, proseMention, citedVia, mentionedVia,
    personChecked: hasPerson,
    engines: enginesUsed, sources };
};

// ---- Opportunity Finder (v1) ---------------------------------------------
// Finds "openings": high-relevance questions in a niche where AI's answer is
// thin or uncontested (few sources, no strong directory/publication, hedged
// answer). These are the queries a business can move into and become the one
// AI names. Demand-volume ranking is intentionally out of scope for v1 — we
// only claim "uncontested", which the finder can measure directly and honestly.
const HEDGE_RE = /\b(it depends|depends on|there (isn't|is not|'s no|are no)|no single|no clear|varies|hard to say|difficult to (say|determine|pinpoint)|i (don't|do not) have|not able to|couldn't find|could not find|several (good )?options|many (good )?options|without more (info|context)|would need more)\b/i;

// Expand a niche seed into ~8 realistic long-tail buyer queries via Claude.
const expandSeedToQueries = async (seed, n = 8) => {
  if (!ANTHROPIC_API_KEY) return [];
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 40000);
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: ctrl.signal,
      headers: { "x-api-key": ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001", max_tokens: Math.min(2400, 200 + n * 30),
        messages: [{ role: "user", content:
          `A local business is in this niche: "${seed}". List ${n} specific, realistic questions a customer might ask an AI assistant to find a business like this. Span the full buyer journey: a few broad "best/top" questions, and many narrow ones by segment, need, situation, budget, and location (for example "for first-time buyers", "open late", "for a specific problem or budget"). Keep them distinct. Return ONLY a JSON array of ${n} short question strings and nothing else.` }],
      }),
    });
    if (!r.ok) return [];
    const j = await r.json();
    const text = (j.content || []).filter((b) => b?.type === "text").map((b) => b.text).join("");
    const m = text.match(/\[[\s\S]*\]/);
    if (!m) return [];
    const arr = JSON.parse(m[0]);
    return Array.isArray(arr) ? [...new Set(arr.filter((x) => typeof x === "string" && x.trim()))].slice(0, n) : [];
  } catch (e) { return []; } finally { clearTimeout(t); }
};

// Lightweight concurrency-limited map (keeps 40 live queries polite).
const mapLimit = async (items, limit, fn) => {
  const out = new Array(items.length); let i = 0;
  const workers = new Array(Math.min(limit, items.length)).fill(0).map(async () => {
    while (i < items.length) { const idx = i++; out[idx] = await fn(items[idx], idx); }
  });
  await Promise.all(workers);
  return out;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hostOf = (u) => (String(u).match(/^https?:\/\/([^\/]+)/i)?.[1] || "").toLowerCase().replace(/^www\./, "");

// AI Citation Scoreboard scan (v1): a wide, affordable battery. Perplexity-first
// so 40 questions stay cheap; "cited" = your domain is among the sources AI drew
// from OR AI named you in the answer. Also tallies who gets cited instead.
// A person/business name is matched only by name-in-answer — there is no domain to cite.
const nameVariants = (name) => {
  const n = String(name || "").replace(/\s+/g, " ").trim();
  return n ? [n] : [];
};

// Shared engine of both scoreboard modes. citeHost is the domain to credit when it appears
// in AI's cited sources (website mode); pass null for name mode, where a "win" is purely AI
// naming the person/business in its answer. queries + seed are prepared by each entry point.
const scoreboardCore = async ({ label, variants, citeHost, seed, queries, branded }) => {
  // One question across all four engines the way the Citation Finder does. Reused for both
  // the unbranded category battery and the short branded battery below.
  const scanOne = async (q) => {
    // Perplexity gets a one-shot 429 retry; the other three run alongside it.
    const pxP = (async () => {
      let r = await callPerplexity(q).catch(() => null);
      if (r && r.error && /429/.test(String(r.error))) { await sleep(2500); r = await callPerplexity(q).catch(() => null); }
      return r;
    })();
    const [px, cl, gm, gpt] = await Promise.all([
      pxP,
      callClaude(q).catch(() => null),
      callGemini(q).catch(() => null),
      callChatGPT(q).catch(() => null),
    ]);

    let hosts = [];
    let text = "";
    const okOf = (r) => r && !r.error;

    if (okOf(px)) {
      if (Array.isArray(px.search_results)) hosts.push(...px.search_results.map((x) => hostOf(x.url)));
      else if (Array.isArray(px.citations)) hosts.push(...px.citations.map(hostOf));
      text += " " + (px.choices?.[0]?.message?.content || "");
    }
    if (okOf(cl)) {
      hosts.push(...extractClaudeSources(cl).map((s) => hostOf(s.url)));
      if (Array.isArray(cl.content)) text += " " + cl.content.filter((b) => b.type === "text").map((b) => b.text).join(" ");
    }
    if (okOf(gm)) {
      hosts.push(...extractGeminiSources(gm).map((s) => hostOf(s.url)));
      text += " " + ((gm.candidates?.[0]?.content?.parts) || []).map((p) => p.text || "").join(" ");
    }
    if (okOf(gpt)) {
      hosts.push(...extractChatGPTSources(gpt).map((s) => hostOf(s.url)));
      const msg = (gpt.output || []).find((o) => o?.type === "message");
      text += " " + ((msg?.content || []).map((c) => c.text || "").join(" "));
    }

    if (!okOf(px) && !okOf(cl) && !okOf(gm) && !okOf(gpt)) return { query: q, error: true };
    hosts = [...new Set(hosts.filter(Boolean))];
    const youHost = citeHost ? hosts.some((h) => h === citeHost || h.endsWith("." + citeHost)) : false;
    const named = mentionsBrand(text, variants);
    return { query: q, owned: youHost || named, hosts };
  };

  const runs = await mapLimit(queries, 4, scanOne);

  const valid = runs.filter((r) => !r.error);
  const total = valid.length;
  if (!total) return { error: "All queries failed (AI engines unreachable)." };
  const cited = valid.filter((r) => r.owned).length;

  const freq = new Map();
  valid.forEach((r) => (r.hosts || []).forEach((h) => {
    if (!h || (citeHost && (h === citeHost || h.endsWith("." + citeHost)))) return;
    freq.set(h, (freq.get(h) || 0) + 1);
  }));
  const ranked = [...freq.entries()].sort((a, b) => b[1] - a[1])
    .map(([host, c]) => ({ host, citedIn: c, ofQueries: total, joinable: isJoinable(host) }));
  const topRival = ranked.find((x) => !x.joinable) || null;
  const openings = ranked.filter((x) => x.joinable).slice(0, 5)
    .map((x) => ({ host: x.host, m: `cited in ${x.citedIn} of ${total} answers · you’re not in it` }));

  const engines = [
    PERPLEXITY_API_KEY && "Perplexity",
    ANTHROPIC_API_KEY && "Claude",
    GEMINI_API_KEY && "Gemini",
    OPENAI_API_KEY && "ChatGPT",
  ].filter(Boolean);

  // A glimpse of the Opportunity Finder, built from data this scan already has:
  // the questions you DON'T win where AI cited the fewest sources are the least
  // locked-down — the fastest lanes to own. The full tool scores this properly.
  const smartRecs = valid
    .filter((r) => !r.owned)
    .map((r) => ({ query: r.query, sources: (r.hosts || []).length }))
    .sort((a, b) => a.sources - b.sources)
    .slice(0, 3)
    .map((x) => ({
      query: x.query,
      note: x.sources <= 3
        ? `only ${x.sources} source${x.sources === 1 ? "" : "s"} cited — wide open`
        : "no clear business owns this yet",
    }));

  // Branded battery: a few questions that name the business directly. When a buyer already
  // knows you, AI almost always finds you — so this is usually high. The contrast with the
  // unbranded number above is the story: you are visible in memory, invisible in discovery.
  let brandedOut = null;
  if (Array.isArray(branded) && branded.length) {
    const bruns = (await mapLimit(branded, 4, scanOne)).filter((r) => !r.error);
    if (bruns.length) brandedOut = { total: bruns.length, cited: bruns.filter((r) => r.owned).length };
  }

  return {
    host: label, seed, total, cited, engines,
    runs: valid.map((r) => ({ query: r.query, owned: !!r.owned })),
    rival: topRival ? { host: topRival.host, citedIn: topRival.citedIn, ofQueries: total } : null,
    openings, smartRecs, branded: brandedOut,
  };
};

// Recover the spaced brand name from the site <title> so name-in-answer matching works for
// multi-word businesses ("omegapropertyinvestments" -> "Omega Property Investments"). Only
// keeps title segments that actually correspond to the domain, so taglines don't leak in.
const brandFromTitle = (title, bare) => {
  const brand = String(bare || "").split(".")[0].toLowerCase();
  if (brand.length < 4) return [];
  const squash = (v) => String(v || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const out = [];
  for (const s of String(title || "").split(/[|\-–—:·•]/).map((x) => x.trim())) {
    if (s.length < 4 || s.length > 60) continue;
    const q = squash(s);
    if (q && (q === brand || brand.includes(q) || q.includes(brand))) out.push(s);
  }
  return [...new Set(out)];
};

// A handful of questions that name the business directly — the "branded" battery. The
// contrast with the unbranded category questions is the whole story (visible by name,
// invisible in discovery). Kept small: it adds cost, and branded answers are consistent.
const brandedQueries = (brand) => {
  const b = String(brand || "").trim();
  if (!b) return [];
  return [`Tell me about ${b}`, `Is ${b} any good`, `${b} reviews`, `What do people say about ${b}`, `Should I choose ${b}`];
};

// "Can AI reach you?" — step one of the report. Cheap, structured signals: is a crawler
// blocked in robots.txt, does the site actually serve real content to GPTBot, is there a
// sitemap (how AI bots really discover pages). This is upstream of citation: if bots can't
// crawl you, nothing else matters.
const scoreboardReach = async (site) => {
  const [robots, homeAsBot, sitemap] = await Promise.all([
    fetchWithTimeout(site.origin + "/robots.txt", {}, 8000),
    fetchWithTimeout(site.url, { headers: { "User-Agent": BOT_UAS.GPTBot } }, 12000),
    fetchWithTimeout(site.origin + "/sitemap.xml", {}, 8000),
  ]);
  const robotsText = robots.text || "";
  const bots = ["GPTBot", "ClaudeBot", "PerplexityBot", "CCBot", "Google-Extended"];
  const blockedBots = bots.filter((b) => {
    const blk = robotsText.match(new RegExp("user-agent:\\s*" + b.replace(/[-]/g, "\\$&") + "[\\s\\S]*?(?=user-agent:|$)", "i"));
    return blk && /disallow:\s*\/\s*(\n|$)/i.test(blk[0]);
  });
  const starBlocked = /user-agent:\s*\*[\s\S]*?disallow:\s*\/\s*(\n|$)/i.test(robotsText);
  const gptbotServed = !!homeAsBot.ok && (homeAsBot.text || "").length > 400;
  const hasSitemap = !!sitemap.ok && /<urlset|<sitemapindex/i.test(sitemap.text || "");
  const canReach = !starBlocked && blockedBots.length === 0 && gptbotServed;
  return { starBlocked, blockedBots, gptbotServed, hasSitemap, canReach };
};

// Website mode: credit the domain when it is cited, name-match the real business name too,
// and build the category seed from what the site actually says it does (service, not the
// nonexistent `category` field that silently left the seed location-only).
const runScoreboardScan = async (domain, seedIn, n = 40) => {
  const site = normalizeUrl(domain);
  const bare = site ? site.host.replace(/^www\./, "") : String(domain).toLowerCase().replace(/^www\./, "");
  const [profile, reach] = await Promise.all([
    siteProfile(site).catch(() => null),
    scoreboardReach(site).catch(() => null),
  ]);
  let seed = (seedIn || "").trim();
  if (!seed) {
    seed = (profile && profile.service)
      ? [profile.service, [profile.city, profile.region].filter(Boolean).join(", ")].filter(Boolean).join(" in ")
      : bare;
  }
  const queries = await expandSeedToQueries(seed, n);
  if (!queries.length) return { error: "Could not generate candidate queries (is ANTHROPIC_API_KEY set?)." };
  const titleNames = brandFromTitle(profile && profile.title, bare);
  const variants = [...new Set([...brandVariants(bare), ...titleNames])];
  const root = bare.split(".")[0];
  const brandName = titleNames[0] || (root.charAt(0).toUpperCase() + root.slice(1));
  const out = await scoreboardCore({ label: bare, variants, citeHost: bare, seed, queries, branded: brandedQueries(brandName) });
  if (out && !out.error) out.reach = reach;
  return out;
};

// Name mode: for a person/business with no website. A "win" is AI naming them in its answer.
// The category seed is required here because there is no site to infer it from.
const runScoreboardScanByName = async (name, seedIn, n = 40) => {
  const clean = String(name || "").replace(/\s+/g, " ").trim();
  if (!clean) return { error: "Give me a name." };
  const seed = (seedIn || "").trim();
  if (!seed) return { error: "For a name, tell me what they do and where — e.g. \"real estate agent in Tampa, FL\"." };
  const variants = nameVariants(clean);
  const queries = await expandSeedToQueries(seed, n);
  if (!queries.length) return { error: "Could not generate candidate queries (is ANTHROPIC_API_KEY set?)." };
  return scoreboardCore({ label: clean, variants, citeHost: null, seed, queries, branded: brandedQueries(clean) });
};

// Score how "open" a query is from a finder result (0-100, higher = more uncontested).
const scoreOpenness = (r) => {
  const sources = r.sources || [];
  const total = sources.length;
  const authRe = /Directory \/ review platform|Publishing \/ press platform|Knowledge base/;
  const auth = sources.filter((s) => authRe.test(s.type)).length;
  const authRatio = total ? auth / total : 0;
  const hedged = HEDGE_RE.test(r.answer || "") || (r.namedInAnswer === false);
  let score = 0; const signals = [];
  if (total <= 3) { score += 40; signals.push(`only ${total} source${total === 1 ? "" : "s"} cited`); }
  else if (total <= 6) { score += 20; signals.push(`few sources cited (${total})`); }
  score += Math.round((1 - authRatio) * 30);
  if (authRatio < 0.34) signals.push("no strong directory or publication dominates the answer");
  if (hedged) { score += 30; signals.push("AI's answer names no clear business"); }
  return { openness: Math.max(0, Math.min(100, score)), signals };
};

const runOpportunityFinder = async (seed) => {
  const queries = await expandSeedToQueries(String(seed).slice(0, 140));
  if (!queries.length) return { error: "Could not generate candidate queries (is ANTHROPIC_API_KEY set?)." };
  const picked = queries.slice(0, 6); // cap the batch — each query is a full multi-engine finder run
  const results = await Promise.all(picked.map(async (q) => {
    const r = await runCitationFinder(q, "example.com"); // domain is a placeholder; we only assess the query
    if (r.error) return { query: q, error: r.error };
    const s = scoreOpenness(r);
    return {
      query: q, openness: s.openness, signals: s.signals,
      total: r.total, engines: r.engines,
      top_sources: (r.sources || []).slice(0, 6).map((x) => ({ name: x.title || x.host, host: x.host, type: x.type })),
    };
  }));
  const ok = results.filter((x) => !x.error).sort((a, b) => b.openness - a.openness);
  return { seed, checked: ok.length, candidates: ok, openings: ok.filter((x) => x.openness >= 50).slice(0, 5) };
};

// server identity (surfaced in the MCP handshake + directory listings)
const SERVER_INFO = {
  name: "specularis-ai-visibility-audit",
  title: "Specularis AI Visibility Audit",
  version: "2.9.0",
  websiteUrl: "https://specularisinc.com/free-audit",
  icons: [
    { src: "https://framerusercontent.com/images/LXIyg0KiJbKOgwh3fUcQRcHXg.png", mimeType: "image/png", theme: "light" },
    { src: "https://framerusercontent.com/images/0m77vnbFvbPOhmqCzxed7R4dugk.png", mimeType: "image/png", theme: "dark" },
  ],
};

const SERVER_INSTRUCTIONS =
  "Specularis runs free AI visibility (GEO/AEO) audits. Call run_ai_visibility_audit with a website_url to get an " +
  "instant snapshot of whether ChatGPT, Claude, Perplexity, and Gemini can find and cite a site (AI crawler access, structured " +
  "data, llms.txt). Pass an email to also trigger the full scored 0–100 PDF report across all 5 pillars. Call " +
  "find_ai_citations with a buyer query + a website to see the exact sources ChatGPT/Perplexity/Claude/Gemini cite for that " +
  "query and whether the site appears in any of them. Use book_strategy_call to share the Specularis booking link.";

// ---- build an MCP server instance ----
function buildServer() {
  const server = new McpServer(SERVER_INFO, { instructions: SERVER_INSTRUCTIONS });

  server.registerTool(
    "run_ai_visibility_audit",
    {
      title: "Run AI Visibility Audit",
      description:
        "Run a free AI visibility (GEO/AEO) audit on a website — checks whether ChatGPT, Claude, Perplexity, and Gemini can find and cite it. Returns an instant snapshot of crawler access, structured data, and llms.txt. If an email is provided, a full scored report (0–100 across 5 pillars, with copy-paste fixes) is emailed as a PDF. Use this whenever a user asks to audit/check a site's AI visibility, GEO, AEO, or whether AI can find them.",
      inputSchema: {
        website_url: z.string().describe("The website to audit, e.g. https://example.com"),
        email: z.string().email().optional().describe("Optional. If provided, the full scored PDF report is emailed here (and the user becomes a Specularis lead). Omit for just the instant snapshot."),
        name: z.string().optional().describe("Optional name for the report greeting."),
        role: z.enum(["Real Estate Agent", "Attorney", "Founder", "Other"]).optional().describe("Optional. Tailors the audit lens — local-service providers are scored on local entity signals, reviews, and directories."),
      },
      outputSchema: {
        website: z.string().describe("The normalized website that was audited."),
        ai_crawler_access: z.string().describe("Whether major AI crawlers (GPTBot, ClaudeBot, PerplexityBot) can access the site."),
        structured_data: z.string().describe("Summary of JSON-LD structured data found on the homepage."),
        llms_txt: z.string().describe("Whether an llms.txt file is present."),
        full_report_status: z.enum(["sent", "failed", "not_requested"]).describe("Status of the full scored PDF report."),
        report_email: z.string().optional().describe("The email the full report was sent to, if requested."),
        booking_url: z.string().describe("Link to book a Specularis strategy call."),
      },
      annotations: {
        title: "Run AI Visibility Audit",
        readOnlyHint: false, // providing an email creates a lead and sends a report
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true, // fetches arbitrary external websites
      },
    },
    async ({ website_url, email, name, role }) => {
      const site = normalizeUrl(website_url);
      if (!site) return { content: [{ type: "text", text: "That doesn't look like a valid website URL. Try something like https://example.com." }], isError: true };

      const snap = await quickSnapshot(site);
      let out = `**AI Visibility snapshot — ${site.host}**\n\n` +
        `- **AI crawler access:** ${snap.crawlers}\n` +
        `- **Structured data (schema):** ${snap.schema}\n` +
        `- **llms.txt:** ${snap.llms}\n\n`;

      let reportStatus = "not_requested";
      if (email) {
        const ok = await triggerFullAudit({ name: name || email.split("@")[0], email, website_url: site.url, role: role || "Other" });
        reportStatus = ok ? "sent" : "failed";
        out += ok
          ? `✅ Your **full report** is on its way to **${email}** — a scored 0–100 audit across all 5 pillars (crawler access, entity & schema, content citability, off-site corroboration, technical foundation) with prioritized, copy-paste fixes, as a PDF. It usually arrives within a few minutes.\n\n` +
            `Want to talk through the fixes and how to get AI recommending you? Book a free 15-min strategy call: ${CONTACT_URL}`
          : `I ran the snapshot above, but couldn't reach the full-report service just now. You can run it directly at ${AUDIT_URL}, or book a call: ${CONTACT_URL}`;
      } else {
        out += `That's a 10-second snapshot. The **full report** scores you 0–100 across all 5 pillars and hands you the exact fixes (with copy-paste schema/robots snippets) as a PDF.\n\n` +
          `**Want it?** Run this again with your \`email\` and I'll send the full report. Or book a free strategy call: ${CONTACT_URL}`;
      }

      return {
        content: [{ type: "text", text: out }],
        structuredContent: {
          website: site.url,
          ai_crawler_access: snap.crawlers,
          structured_data: snap.schema,
          llms_txt: snap.llms,
          full_report_status: reportStatus,
          ...(email ? { report_email: email } : {}),
          booking_url: CONTACT_URL,
        },
      };
    }
  );

  server.registerTool(
    "book_strategy_call",
    {
      title: "Book a Strategy Call",
      description: "Get the link to book a free Specularis strategy call about AI visibility / GEO / AEO.",
      outputSchema: {
        booking_url: z.string().describe("Link to book a free 15-minute Specularis strategy call."),
      },
      annotations: {
        title: "Book a Strategy Call",
        readOnlyHint: true,
        openWorldHint: false,
      },
    },
    async () => ({
      content: [{ type: "text", text: `Book a free 15-minute Specularis strategy call here: ${CONTACT_URL}` }],
      structuredContent: { booking_url: CONTACT_URL },
    })
  );

  server.registerTool(
    "find_ai_citations",
    {
      title: "Find AI Citation Sources",
      description:
        "Given a buyer query (e.g. 'best real estate agent in Tampa') and a website domain, find the exact sources ChatGPT, Perplexity, Claude, and Gemini cite when answering that query — and whether the domain appears in any of them. Returns the ranked source list (with which engine cites each) and an 'appears in X of N' gap. Use this whenever a user wants to know where AI gets its answers about their industry, which pages AI trusts for a query, or whether their business shows up in AI recommendations.",
      inputSchema: {
        query: z.string().describe("The question a customer would ask AI, e.g. 'best personal injury lawyer in Miami'."),
        domain: z.string().describe("The website to check for, e.g. example.com"),
      },
      outputSchema: {
        query: z.string(),
        domain: z.string(),
        total_sources: z.number().describe("How many distinct sources AI cites for this query."),
        appears_in: z.number().describe("How many of those sources the domain currently appears in."),
        sources: z.array(z.object({
          rank: z.number(),
          name: z.string(),
          host: z.string(),
          type: z.string().describe("Source type, e.g. Directory / review platform, Reddit thread, Website / blog."),
          engines: z.array(z.string()).describe("Which AI engines cite this source (Perplexity, Claude)."),
          you_appear: z.boolean(),
        })),
        booking_url: z.string(),
      },
      annotations: {
        title: "Find AI Citation Sources",
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true, // queries live AI engines + fetches external pages
      },
    },
    async ({ query, domain }) => {
      if (!query || !domain) return { content: [{ type: "text", text: "Please provide both a buyer query and a website domain." }], isError: true };
      if (!PERPLEXITY_API_KEY && !ANTHROPIC_API_KEY) return { content: [{ type: "text", text: "The citation finder isn't configured on the server yet." }], isError: true };
      if (!mcpAllow()) return { content: [{ type: "text", text: `The free citation finder has hit today's usage limit. Try again tomorrow, or run the full audit: ${AUDIT_URL}` }], isError: true };

      const r = await runCitationFinder(query, domain);
      if (r.error) return { content: [{ type: "text", text: `Couldn't complete the citation check: ${r.error}` }], isError: true };

      const lines = r.sources.map((s, i) =>
        `${i + 1}. ${s.title || s.host} (${s.host}) — ${s.type} — cited by ${s.engines.join(" & ")} — ${s.appearsYou ? "✅ YOU APPEAR" : "not listed"}`).join("\n");
      const text =
        `**Where AI cites for "${r.query}"**\n\n` +
        `AI (${r.engines.join(" + ")}) cites **${r.total} sources** for this query. **${r.domain} appears in ${r.inCount} of ${r.total}.**\n\n` +
        `${lines}\n\n` +
        `These sources are the target list — getting cited *in* them is how ${r.domain} starts showing up in AI answers. ` +
        `Run a full AI visibility audit: ${AUDIT_URL}`;

      return {
        content: [{ type: "text", text }],
        structuredContent: {
          query: r.query,
          domain: r.domain,
          total_sources: r.total,
          appears_in: r.inCount,
          sources: r.sources.map((s, i) => ({ rank: i + 1, name: s.title || s.host, host: s.host, type: s.type, engines: s.engines, you_appear: !!s.appearsYou })),
          booking_url: AUDIT_URL,
        },
      };
    }
  );

  return server;
}

// ---- Streamable HTTP transport (stateless) ----
const app = express();
app.set("trust proxy", true); // Railway sits behind a proxy — trust X-Forwarded-For for real client IPs
app.use(express.json());
// Serve everything in public/assets (press creatives, logo, etc.) with light caching
app.use("/assets", express.static(join(__dirname, "public", "assets"), { maxAge: "1d" }));

app.get("/", (_req, res) => res.json({
  name: "specularis-ai-visibility-audit",
  status: "ok",
  mcp: "/mcp",
  // Whether the badge signing key is a real one or the public fallback baked into
  // the repo. A boolean only — never the value, and never a hash of it.
  version: SERVER_INFO.version,
  badgeSecretSet: BADGE_SECRET !== "specularis-badge-dev-secret",
  // Booleans only - never the values. Tells us whether a variable reached the
  // running process, which is the thing Railway's UI cannot confirm.
  notionTokenSet: !!NOTION_TOKEN,
  notionAuditsDbSet: !!NOTION_AUDITS_DB,
  deepKeySet: !!DEEP_KEY,
}));


// Public sample audit report (embedded by URL on specularisinc.com/sample-report)
app.get("/sample-report", (_req, res) => {
  if (!SAMPLE_REPORT_HTML) return res.status(404).send("Not found");
  res.type("html").send(SAMPLE_REPORT_HTML);
});

// Design reference for the homepage redesign (not linked publicly; visual spec only)
app.get("/hero-preview", (_req, res) => {
  if (!HERO_PREVIEW_HTML) return res.status(404).send("Not found");
  res.type("html").send(HERO_PREVIEW_HTML);
});

// Client scoreboard — Savage Flight (self-contained; shareable + embeddable)
app.get("/savage-flight", (_req, res) => {
  if (!SAVAGE_FLIGHT_HTML) return res.status(404).send("Not found");
  res.type("html").send(SAVAGE_FLIGHT_HTML);
});

// Client scoreboard — Pavilion Construction
app.get("/pavilion-construction", (_req, res) => {
  if (!PAVILION_HTML) return res.status(404).send("Not found");
  res.type("html").send(PAVILION_HTML);
});

// Client scoreboard — Category Management Association (catman.global)
app.get("/catman", (_req, res) => {
  if (!CATMAN_HTML) return res.status(404).send("Not found");
  res.type("html").send(CATMAN_HTML);
});

// Client scoreboard — H2O International (H2O In Home)
app.get("/h2o-international", (_req, res) => {
  if (!H2O_HTML) return res.status(404).send("Not found");
  res.type("html").send(H2O_HTML);
});

// Client scoreboard — FxMEDUS (Julian Borges, MD)
app.get("/fxmedus", (_req, res) => {
  if (!FXMEDUS_HTML) return res.status(404).send("Not found");
  res.type("html").send(FXMEDUS_HTML);
});

// Client scoreboard — Roaring Fork Landscapes (Tom Friel)
app.get("/roaring-fork-landscapes", (_req, res) => {
  if (!RFL_HTML) return res.status(404).send("Not found");
  res.type("html").send(RFL_HTML);
});

// Client scoreboard — Top-Notch Plumbing, Heating & Air (Adrian Vigil)
app.get("/top-notch-plumbing", (_req, res) => {
  if (!TNP_HTML) return res.status(404).send("Not found");
  res.type("html").send(TNP_HTML);
});

app.get("/omega-property", (_req, res) => {
  if (!OMEGA_HTML) return res.status(404).send("Not found");
  res.type("html").send(OMEGA_HTML);
});

app.get("/tomii", (_req, res) => {
  if (!TOMII_HTML) return res.status(404).send("Not found");
  res.type("html").send(TOMII_HTML);
});

// Client scoreboard — DoCurious
app.get("/docurious", (_req, res) => {
  if (!DOCURIOUS_HTML) return res.status(404).send("Not found");
  res.type("html").send(DOCURIOUS_HTML);
});

// Internal index of every prospect scoreboard — the "one spot" home base.
// Not linked from the public site; add a new card here every time a
// scoreboard ships. Distinct from /dashboard (the client-results tracker).
app.get("/prospects", (_req, res) => {
  if (!PROSPECTS_HTML) return res.status(404).send("Not found");
  res.type("html").send(PROSPECTS_HTML);
});

// Client scoreboard — Skyline Property Experts (Scott Podvin)
app.get("/skylinepropertyexperts", (_req, res) => {
  if (!SKYLINE_HTML) return res.status(404).send("Not found");
  res.type("html").send(SKYLINE_HTML);
});

// Copy-source for restoring the Tampa study article body into the Framer CMS
app.get("/tampa-article", (_req, res) => {
  if (!TAMPA_ARTICLE_HTML) return res.status(404).send("Not found");
  res.type("html").send(TAMPA_ARTICLE_HTML);
});

// Copy-source for the "Roman mineral" disambiguation article body
app.get("/mineral-article", (_req, res) => {
  if (!MINERAL_ARTICLE_HTML) return res.status(404).send("Not found");
  res.type("html").send(MINERAL_ARTICLE_HTML);
});

// Demo of the AI Citation Source Finder lead-magnet results page
app.get("/citation-finder-demo", (_req, res) => {
  if (!CITATION_FINDER_HTML) return res.status(404).send("Not found");
  res.type("html").send(CITATION_FINDER_HTML);
});

// The live AI Citation Source Finder tool (input form -> results)
app.get("/finder", (_req, res) => {
  if (!FINDER_HTML) return res.status(404).send("Not found");
  res.type("html").send(FINDER_HTML);
});

// Shareable "gap" chart image for a query+domain. ?q=&d= runs the finder live; ?demo=1 previews with sample data.
app.get("/gap-image", (_req, res) => {
  if (!GAP_IMAGE_HTML) return res.status(404).send("Not found");
  res.type("html").send(GAP_IMAGE_HTML);
});

// Press & media kit (boilerplate, facts, story angles, proof, downloadable creatives)
app.get(["/press", "/media-kit"], (_req, res) => {
  if (!PRESS_HTML) return res.status(404).send("Not found");
  res.type("html").send(PRESS_HTML);
});

// AI Citation Scoreboard — live per-business report built on the deep scan.
// ?d=<domain>&k=<DEEP_KEY> runs a real scan; ?demo=1 previews with sample data.
app.get("/scoreboard", (_req, res) => {
  if (!SCOREBOARD_HTML) return res.status(404).send("Not found");
  res.type("html").send(SCOREBOARD_HTML);
});

// Wide, affordable scoreboard scan (40 questions, Perplexity-first) + competitor.
// Gated like the deep audit. ?d=<domain>&k=<DEEP_KEY>&seed=<niche?>&n=<count?>
app.get("/api/scoreboard-scan", async (req, res) => {
  if (!deepAuthorised(req)) return res.status(401).json({ error: "Unauthorized" });
  const name = String(req.query.name || "").trim();
  const hasDomain = !!normalizeUrl(String(req.query.d || ""));
  // Name mode: no website, just a person/business name + a category seed.
  if (!hasDomain && name) {
    try {
      const n = Math.min(40, Math.max(8, Number(req.query.n) || 20));
      const out = await runScoreboardScanByName(name, String(req.query.seed || ""), n);
      if (out.error) return res.status(out.error.startsWith("For a name") ? 400 : 502).json(out);
      res.json(out);
    } catch (e) { res.status(500).json({ error: "scoreboard scan failed: " + String(e).slice(0, 160) }); }
    return;
  }
  if (!hasDomain) return res.status(400).json({ error: "Give me a domain, or a name + what they do." });
  try {
    const n = Math.min(40, Math.max(8, Number(req.query.n) || 20));
    const out = await runScoreboardScan(String(req.query.d), String(req.query.seed || ""), n);
    if (out.error) return res.status(502).json(out);
    res.json(out);
  } catch (e) { res.status(500).json({ error: "scoreboard scan failed: " + String(e).slice(0, 160) }); }
});

// ---- Async scoreboard jobs ----
// A full scan runs ~80 live AI calls over 1-3 minutes. Holding one HTTP request open
// that long dies behind Railway's gateway ("Application failed to respond", 502). So the
// page STARTS a job (returns instantly), the scan runs in the background here, and the
// page POLLS for the result. Each request is sub-second, so it can never time out.
// In-memory store is fine: this runs as a single Railway instance (same as the rate limiter).
const SCAN_JOBS = new Map();
const SCAN_JOB_TTL = 15 * 60 * 1000;
const newJobId = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
const pruneScanJobs = () => {
  const now = Date.now();
  for (const [id, j] of SCAN_JOBS) if (j.status !== "running" && now - j.at > SCAN_JOB_TTL) SCAN_JOBS.delete(id);
};

// Resolve query params to a runnable scan (website or name mode), or an error to return.
const resolveScanRun = (req) => {
  const name = String(req.query.name || "").trim();
  const hasDomain = !!normalizeUrl(String(req.query.d || ""));
  const n = Math.min(40, Math.max(8, Number(req.query.n) || 20));
  const seed = String(req.query.seed || "");
  if (!hasDomain && name) return { run: () => runScoreboardScanByName(name, seed, n) };
  if (!hasDomain) return { error: "Give me a domain, or a name + what they do." };
  return { run: () => runScoreboardScan(String(req.query.d), seed, n) };
};

app.get("/api/scoreboard-scan/start", (req, res) => {
  if (!deepAuthorised(req)) return res.status(401).json({ error: "Unauthorized" });
  const r = resolveScanRun(req);
  if (r.error) return res.status(400).json({ error: r.error });
  pruneScanJobs();
  if (SCAN_JOBS.size > 200) { // safety cap: drop the oldest finished/oldest job
    const oldest = [...SCAN_JOBS.entries()].sort((a, b) => a[1].at - b[1].at)[0];
    if (oldest) SCAN_JOBS.delete(oldest[0]);
  }
  const jobId = newJobId();
  SCAN_JOBS.set(jobId, { status: "running", at: Date.now(), result: null, error: null });
  // Fire and forget — the scan keeps running after this response is sent.
  r.run().then((out) => {
    const j = SCAN_JOBS.get(jobId); if (!j) return;
    if (out && out.error) { j.status = "error"; j.error = out.error; } else { j.status = "done"; j.result = out; }
    j.at = Date.now();
  }).catch((e) => {
    const j = SCAN_JOBS.get(jobId); if (!j) return;
    j.status = "error"; j.error = "scoreboard scan failed: " + String(e).slice(0, 160); j.at = Date.now();
  });
  res.json({ jobId });
});

app.get("/api/scoreboard-scan/status", (req, res) => {
  if (!deepAuthorised(req)) return res.status(401).json({ error: "Unauthorized" });
  const job = SCAN_JOBS.get(String(req.query.job || ""));
  if (!job) return res.status(404).json({ error: "That scan expired or was lost. Run it again." });
  if (job.status === "running") return res.json({ status: "running" });
  if (job.status === "error") return res.json({ status: "error", error: job.error });
  return res.json({ status: "done", result: job.result });
});

// Opportunity Finder (v1) — gated (secret) + costly: expands a niche seed into
// candidate queries, runs each through the finder, ranks by "openness".
// POST { seed }  header/query: key=OPPORTUNITY_KEY
app.post("/opportunity-finder", async (req, res) => {
  try {
    const key = req.query.key || req.headers["x-opportunity-key"] || (req.body || {}).key;
    if (!OPPORTUNITY_KEY || key !== OPPORTUNITY_KEY) return res.status(403).json({ error: "forbidden" });
    const { seed } = req.body || {};
    if (!seed) return res.status(400).json({ error: "seed is required (e.g. 'real estate agent in Tampa')" });
    if (!mcpAllow()) return res.status(429).json({ error: "daily usage limit reached" });
    const out = await runOpportunityFinder(seed);
    if (out.error) return res.status(502).json(out);
    res.json(out);
  } catch (e) { res.status(500).json({ error: "internal error" }); }
});

// AI Citation Source Finder — core endpoint. POST { query, domain } -> real cited sources + presence.
app.post("/citation-finder", async (req, res) => {
  try {
    const { query, domain, email, personName, personUrls, personContext, personNameVariants } = req.body || {};
    if (!query || !domain) return res.status(400).json({ error: "query and domain are required" });
    const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.ip || "unknown";
    // The public limit exists so strangers cannot burn the Perplexity budget. An
    // authenticated operator running a prospect workup is not that.
    const rl = deepAuthorised(req) ? { ok: true } : rateLimitFinder(ip);
    if (!rl.ok) return res.status(429).json({ error: rl.reason === "daily"
      ? "This free tool has hit today's usage limit. Please try again tomorrow — or run the full audit."
      : "You've run a few checks in a short window. Give it a few minutes and try again." });
    if (!PERPLEXITY_API_KEY && !ANTHROPIC_API_KEY) return res.status(503).json({ error: "PERPLEXITY_API_KEY not set on the server" });
    if (email) console.log("CITATION-FINDER LEAD:", JSON.stringify({ email, domain, query, at: new Date().toISOString() }));

    // Founder-as-brand: present only when the caller supplied a name plus at least
    // one profile URL. `personUrls` arrives as an array from the multi-URL form
    // field; a bare string is tolerated too since a single LinkedIn field is the
    // common case.
    const urls = Array.isArray(personUrls) ? personUrls : (personUrls ? [personUrls] : []);
    const variantsIn = Array.isArray(personNameVariants) ? personNameVariants : (personNameVariants ? [personNameVariants] : []);
    const person = (personName && urls.filter(Boolean).length)
      ? { name: String(personName).slice(0, 120), urls: urls.filter(Boolean).slice(0, 5),
          // Free-text disambiguation terms (e.g. "founder of Specularis, Miami") take
          // priority over the domain-derived business variants — the person filling
          // this in knows what actually distinguishes them from a same-named
          // stranger better than a guess from their domain string can.
          context: Array.isArray(personContext) ? personContext.filter(Boolean).slice(0, 5) : [],
          // Nicknames/alternate spellings AI might say instead of the exact full
          // name ("Adev" instead of "Adev Aarons"), so a real mention doesn't get
          // missed just because it wasn't spelled the one way we asked for.
          nameVariants: variantsIn.filter(Boolean).slice(0, 5) }
      : null;

    const r = await runCitationFinder(query, domain, person);
    if (r.error) return res.status(502).json({ error: r.error });
    if (email) logLeadToNotion({ email, domain: r.domain, query: r.query, inCount: r.inCount, total: r.total }); // fire-and-forget
    // status/linkedCitation/proseMention are the whole point of this endpoint: whether
    // the domain is a clickable source (cited), just named with no link (mentioned),
    // or not in the answer at all (absent). Dropping them here is how a real
    // cited/mentioned split silently turned back into a single yes/no on the frontend.
    // citedVia/mentionedVia/personChecked exist so a founder-as-brand run can say
    // WHICH identity earned the result — "cited via LinkedIn" reads very differently
    // to the person than "cited via specularisinc.com" — instead of collapsing both
    // into one undifferentiated yes.
    res.json({ query: r.query, domain: r.domain, answer: r.answer, total: r.total, inCount: r.inCount,
      unknownCount: r.unknownCount, namedInAnswer: r.namedInAnswer, status: r.status,
      linkedCitation: r.linkedCitation, proseMention: r.proseMention,
      citedVia: r.citedVia, mentionedVia: r.mentionedVia, personChecked: r.personChecked,
      engines: r.engines, sources: r.sources });
  } catch (e) {
    res.status(500).json({ error: "internal error" });
  }
});


// Instant scan API — cheap signals only, no LLM cost
app.get("/api/scan", async (req, res) => {
  try {
    const site = normalizeUrl(String(req.query.d || ""));
    if (!site) return res.status(400).json({ error: "Give me a domain, like example.com" });
    const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.ip || "unknown";
    const rl = rateLimitFinder(ip);
    if (!rl.ok) return res.status(429).json({ error: rl.reason === "daily"
      ? "This free tool has hit today's limit. Try again tomorrow, or run the full audit."
      : "That's a few checks in a short window. Give it a minute." });
    const fresh = String(req.query.fresh || "") === "1";
    const cite = await getCitationSignal(site, fresh);
    const r = await scoreSnapshot(site, cite);
    r.badge = badgeUrl(site.host.replace(/^www\./, ""), r.total, r.grade);
    // Pillars 4 and 5 are scored in the open but explained only after an email.
    // Strip the working: which query, which sources, what is missing technically.
    // Scores are public. The evidence behind them is what the email buys: the
    // buyer questions we asked, who got cited instead, the press and community
    // signals, and which pages we probed.
    delete r.citation;
    delete r.corroboration;
    delete r.sameAs;
    delete r.deepPages;
    delete r.datedItems;
    delete r.sitemapUrls;
    delete r.daysSinceUpdate;
    r.locked = {
      offsite: { measured: !!r.offsiteMeasured, score: r.pillars.offsite },
      technical: { score: r.pillars.technical },
    };
    delete r.hasCanonical; delete r.hasMetaDesc; delete r.hasTitle;
    if (r.inconclusive) return res.status(200).json({ inconclusive: true, host: r.host, error: r.inconclusiveReason });
    if (!r.reachable && !r.botBlocked) return res.status(502).json({ error: "Could not reach that site. Check the domain and try again." });
    res.json(r);
  } catch (e) { res.status(500).json({ error: "Something went wrong on our side." }); }
});

app.get("/scan", (_req, res) => {
  if (!SCAN_HTML) return res.status(404).send("Not found");
  res.type("html").send(SCAN_HTML);
});

// Hand off to the existing n8n audit for the full scored report
// The three things a prospect asks the moment they see a low off-site score:
// what did you ask, who came up instead, and where is that coming from.
// Split by whether they can realistically get in: a directory is a to-do,
// a rival's own domain is not.
const citationDetail = (cite) => {
  const runs = (cite && cite.runs) || [];
  if (!runs.length) return null;
  const freq = new Map();
  runs.forEach(run => (run.cited || []).forEach(x => {
    if (x.you) return;
    freq.set(x.host, (freq.get(x.host) || 0) + 1);
  }));
  // Rank everything before splitting. Truncating first drops the directories a
  // business can actually join whenever rivals hold the top slots - which is the
  // normal case for a business that is not yet cited, and exactly when the target
  // list matters most.
  const ranked = [...freq.entries()].sort((a, b) => b[1] - a[1])
    .map(([host, c]) => ({ host, cited_in: c, of_queries: runs.length,
      type: classifySource("https://" + host), joinable: isJoinable(host) }));
  const linkedCount = runs.filter(r => r.linkedCitation).length;
  const mentionedCount = runs.filter(r => r.proseMention).length;
  return {
    queries_tested: runs.length,
    queries_cited: runs.filter(r => r.named > 0 || r.answerNamed).length,
    // The linked-vs-mentioned split, and the rate that turns it into one number a
    // prospect can act on: what share of the times AI knew about them did it
    // actually link them. See runCitationFinder's linkedCitation/proseMention.
    queries_linked_citation: linkedCount,
    queries_mentioned_only: mentionedCount,
    citation_conversion_rate: (linkedCount + mentionedCount) > 0
      ? Math.round((linkedCount / (linkedCount + mentionedCount)) * 100) : null,
    queries: runs.map(r => ({
      stage: r.stage, query: r.query,
      named_in_answer: !!r.answerNamed,
      status: r.status || (r.linkedCitation ? "cited" : (r.proseMention ? "mentioned" : "absent")),
      sources_mentioning_you: r.named,
      cited_sources: (r.cited || []).map(x => x.host).slice(0, 8),
    })),
    targets: ranked.filter(x => x.joinable).slice(0, 8),
    rivals: ranked.filter(x => !x.joinable).slice(0, 8),
  };
};

// What to change first, ordered by how fast it can be done. Every item carries
// the measurement that produced it and the points it recovers, so this is a
// worklist built from this site rather than generic GEO advice.
const quickWins = (s, cd) => {
  if (!s || s.inconclusive) return [];
  const w = [];
  const add = (effort, action, why, points, pillar) =>
    w.push({ effort, action, why, points: Math.max(0, Math.round(points)), pillar });

  if (s.starBlocked) add("today", "Remove the wildcard block in robots.txt",
    "robots.txt turns away every crawler, so no engine can read this site at all.",
    20 - s.pillars.access, "crawler access");
  else if ((s.named || []).length) add("today",
    "Allow " + s.named.join(", ") + " in robots.txt",
    "These crawlers are refused today while a normal browser gets in.",
    20 - s.pillars.access, "crawler access");

  if (!s.hasOrg) add("today", "Add Organization schema to the homepage",
    "Nothing machine-readable says what this business is, so engines have to guess.", 5, "entity");
  else if (!s.hasAddress) add("today", "Add a postal address to the Organization schema",
    "The schema exists but does not say where this business operates.", 3, "entity");
  if (!s.llmsPresent) add("today", "Publish /llms.txt",
    "A short file pointing engines to your key pages. Fifteen minutes to add, but most AI crawlers currently ignore it, so treat it as a tidy-up, not a lever. Your sitemap does the real work of getting pages crawled.", 2, "technical");
  else if (!s.llmsUseful) add("today", "Fill in /llms.txt - it exists but is effectively empty",
    "The file is being served but carries nothing an engine can use. Low priority: most AI crawlers barely touch it today.", 1, "technical");
  if (!s.hasMetaDesc) add("today", "Add a meta description to the homepage",
    "Engines frequently quote it verbatim when summarising a business.", 2, "technical");
  if (!s.hasTitle) add("today", "Add a page title", "There is no title tag to name you with.", 1, "technical");
  if (!s.hasCanonical) add("today", "Add a canonical tag",
    "Without one, duplicate URLs split whatever authority you have.", 1, "technical");
  if (!s.hasSitemap) add("today", "Publish a sitemap.xml",
    "This is how AI crawlers actually discover your pages, far more than llms.txt does. Without it, bots find pages by luck instead of from a list. Higher impact than it looks.", 3, "technical");

  if (cd && cd.targets && cd.targets.length) {
    const top = cd.targets.slice(0, 3);
    add("this month",
      "Get listed in " + top.map(t => t.host).join(", "),
      "AI cited " + (top[0].host) + " in " + top[0].cited_in + " of " + top[0].of_queries +
      " buyer questions we asked, and you are not on it. These accept new listings.",
      Math.min(8, 3 * top.length), "off-site");
  }
  if (s.profilesVerified < 2) add("this month",
    "Claim your profiles and link them back with sameAs",
    (s.profilesVerified === 1
      ? "Only one verified profile confirms this business exists anywhere but its own website."
      : "Nothing outside this website confirms the business exists."), 5, "off-site");
  if (s.daysSinceUpdate === null || s.daysSinceUpdate > 180) add("this month",
    "Publish something with a visible date on it",
    s.daysSinceUpdate === null ? "No dated content found, so engines cannot tell if this site is current."
      : "Nothing dated in the last " + s.daysSinceUpdate + " days.",
    10 - s.pillars.freshness, "freshness");
  if (!s.answerShaped) add("this month",
    "Add question-shaped headings with a direct answer underneath",
    (s.questionHeads === 1
      ? "Only one heading is phrased as a question, so there is little here in a form an engine can lift."
      : "No headings are phrased as questions, so there is little here in a form an engine can lift."), 4, "content");

  const rank = { today: 0, "this month": 1 };
  return w.filter(x => x.points > 0 || x.effort === "today")
          .sort((a, b) => (rank[a.effort] - rank[b.effort]) || (b.points - a.points));
};

// Read-only: what would we ask the engines about this site? No engine calls, so
// this can be checked against a hundred sites for the price of a Haiku call each.
app.get("/api/queries", async (req, res) => {
  try {
    const site = normalizeUrl(req.query.d || "");
    if (!site) return res.status(400).json({ error: "bad domain" });
    const profile = await siteProfile(site);
    const queries = buyerQueryMatrix(profile);
    // Hardest first for what we measure, easiest first for what we suggest.
    const core = queries.filter(q => q.tier === "core").slice(0, 5);
    const tail = queries.filter(q => q.tier === "longtail")
      .sort((x, y) => y.ease - x.ease).slice(0, 5);
    res.json({ host: site.host, profile, queries,
      measure: core, suggest: tail,
      measurable: queries.length > 0,
      reason: queries.length ? null
        : (profile.reachable ? "could not determine what this business does from its homepage"
                             : "homepage could not be read from here") });
  } catch (e) { res.status(500).json({ error: String(e).slice(0, 160) }); }
});

app.post("/api/full-report", async (req, res) => {
  try {
    const { email, domain, name, role } = req.body || {};
    if (!email || !domain) return res.status(400).json({ error: "email and domain required" });
    const site = normalizeUrl(domain);
    if (!site) return res.status(400).json({ error: "bad domain" });
    const bare = site.host.replace(/^www\./, "");

    // The report is addressed to this name. Prefer what they typed; only fall back
    // to the email local part, tidied, so we never head a PDF with "adev.aarons".
    const tidy = String(email).split("@")[0].replace(/[._-]+/g, " ").trim()
      .replace(/\b\w/g, (c) => c.toUpperCase());
    const leadName = (name && String(name).trim()) || tidy || "there";

    // 1) kick off the full n8n audit so the PDF still lands in their inbox.
    //    The scan already scored this site; send those numbers along so the report
    //    explains them rather than grading it a second time and disagreeing.
    // Free tier deliberately. The n8n workflow runs its own Perplexity and Claude
    // answer tests downstream with a better query set, so paying here would buy the
    // same measurement twice - and feeding a weaker query set into the off-site
    // pillar moves the score for a reason that has nothing to do with the business.
    const citeForReport = await getCitationSignal(site).catch(() => null);
    const snap = await scoreSnapshot(site, citeForReport).catch(() => null);
    const authoritative = snap && !snap.inconclusive ? {
      total_score: snap.total,
      grade: snap.grade,
      scored_out_of: snap.scoredOutOf,
      offsite_measured: snap.offsiteMeasured,
      pillar_scores: {
        crawler_access: snap.pillars.access,
        entity_schema: snap.pillars.entity,
        content_citability: snap.pillars.content,
        off_site: snap.pillars.offsite,
        freshness: snap.pillars.freshness,
        technical: snap.pillars.technical,
      },
      pillar_max: snap.pillarMax,
    } : null;
    const cd = citationDetail(citeForReport);
    // What already corroborates this business off-site. The report cross-references
    // it against what the engines actually cite, because a business with press that
    // never gets pulled has a different problem from one with no press at all.
    const corr = snap ? {
      wikipedia: !!(snap.corroboration && snap.corroboration.wikipedia),
      wikidata: !!(snap.corroboration && snap.corroboration.wikidata),
      wikipedia_inbound: (snap.corroboration && snap.corroboration.wikiLinks) || 0,
      news: (snap.corroboration && snap.corroboration.news) || 0,
      reddit: (snap.corroboration && snap.corroboration.reddit) || 0,
      hacker_news: (snap.corroboration && snap.corroboration.hn) || 0,
      profiles_declared: snap.profilesDeclared || 0,
      profiles_verified: snap.profilesVerified || 0,
      profiles: (snap.sameAs || []).slice(0, 12),
    } : null;
    // The queries this business could realistically win, derived from what the site
    // says it does. One Haiku call, no engine calls, so it costs almost nothing.
    const prof = await siteProfile(site).catch(() => null);
    const matrix = prof ? buyerQueryMatrix(prof) : [];
    const suggested = matrix.filter(q => q.tier === "longtail")
      .sort((x, y) => y.ease - x.ease).slice(0, 5)
      .map(q => ({ query: q.query, why: q.why }));
    const auditPayload = { name: leadName, email, website_url: site.url,
                           role: role || "Other", scores: authoritative,
                           citation: cd, corroboration: corr,
                           suggested_queries: suggested,
                           quick_wins: quickWins(snap, cd) };
    triggerFullAudit(auditPayload).catch(() => {});

    if (!PERPLEXITY_API_KEY && !ANTHROPIC_API_KEY) {
      return res.json({ emailed: true, live: false, sentToN8n: auditPayload,
                        note: "Full report is on its way by email." });
    }

    // 2) the citation data is already measured and cached from the scan, so the
    //    page shows the same numbers the score was built from. Nothing moves.
    const c = citeForReport;
    res.json({
      emailed: true, live: !!(c && c.ok), sentToN8n: auditPayload,
      backing: c && c.ok ? {
        sources: c.brandSources, mentioning: c.brandMentions,
        recognised: c.recognised, engines: c.engines
      } : null,
      recommended: c && c.ok ? {
        query: c.query, sources: c.buyerSources, named: c.buyerCited,
        engines: c.engines, cited: c.cited.slice(0, 6)
      } : null,
      // the free corroboration signals behind the off-site score
      corroboration: c && c.free ? c.free : null,
      // every buyer question we asked and what came back
      queries: c && c.runs ? c.runs.map(r => ({ stage: r.stage, query: r.query,
        sources: r.sources, named: r.named, cited: (r.cited || []).slice(0, 6) })) : [],
      // who keeps getting cited instead, across the whole set
      competitors: c && c.runs ? (() => {
        const f = new Map();
        c.runs.forEach(run => (run.cited || []).forEach(x => {
          if (x.you) return; f.set(x.host, (f.get(x.host) || 0) + 1);
        }));
        return [...f.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)
          .map(([host, n]) => ({ host, citedIn: n, ofQueries: c.runs.length }));
      })() : [],
      citationDetail: cd,
      quickWins: quickWins(snap, cd),
      freshness: snap ? { daysSinceUpdate: snap.daysSinceUpdate, datedItems: snap.datedItems,
                          sitemapUrls: snap.sitemapUrls } : null,
      pages: snap && snap.deepPages ? snap.deepPages : [],
      // pillar 5's working, so the page can explain the technical score too
      technical: snap ? {
        score: snap.pillars.technical,
        sitemap: snap.hasSitemap, canonical: snap.hasCanonical,
        metaDescription: snap.hasMetaDesc, title: snap.hasTitle,
        llms: snap.llmsPresent, llmsUseful: snap.llmsUseful,
      } : null
    });
  } catch (e) { res.status(500).json({ error: "internal error" }); }
});


// ---- Badge: a frozen, signed snapshot. Score is in the URL and cannot be forged. ----
const badgeSign = (host, score, grade, dt) =>
  createHmac("sha256", BADGE_SECRET).update([host, score, grade, dt].join("|")).digest("base64url").slice(0, 16);

const badgeUrl = (host, score, grade) => {
  const dt = new Date().toISOString().slice(0, 7); // YYYY-MM, the "as of" stamp
  const sig = badgeSign(host, score, grade, dt);
  return `/badge.svg?d=${encodeURIComponent(host)}&s=${score}&g=${grade}&t=${dt}&k=${sig}`;
};

const badgeSvg = (host, score, grade, dt) => {
  const scored = Number.isFinite(score);
  const col = !scored ? "#5b6167" : score >= 85 ? "#2f9e5e" : score >= 60 ? "#e0952f" : "#b3402c";
  const w = 268, h = 66;
  const when = dt ? String(dt) : "";
  const label = scored ? `Site readiness ${score} of 100 for ${host}` : `Site readiness could not be measured for ${host}`;
  const value = scored
    ? `${score}<tspan fill="#5b6167" font-size="14"> / 100</tspan> <tspan fill="${col}" font-size="20">${grade}</tspan>`
    : `<tspan font-size="17">not measurable</tspan>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">
  <rect width="${w}" height="${h}" rx="6" fill="#111214"/>
  <rect x="0" y="0" width="4" height="${h}" rx="2" fill="${col}"/>
  <text x="20" y="24" fill="#8c9298" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="9" letter-spacing="2.2">SITE READINESS</text>
  <text x="20" y="50" fill="#ffffff" font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif" font-size="26" font-weight="700" letter-spacing="-0.8">${value}</text>
  <text x="${w - 20}" y="24" text-anchor="end" fill="#5b6167" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="9" letter-spacing="1.6">SPECULARIS</text>
  <text x="${w - 20}" y="43" text-anchor="end" fill="#8c9298" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="9.5">${String(host).slice(0, 28)}</text>
  <text x="${w - 20}" y="56" text-anchor="end" fill="#5b6167" font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="8.5">as of ${when}</text>
</svg>`;
};

app.get("/badge.svg", async (req, res) => {
  res.set("Content-Type", "image/svg+xml").set("Cache-Control", "public, max-age=86400, immutable");
  try {
    const host = String(req.query.d || "").toLowerCase().replace(/^www\./, "");
    const score = parseInt(req.query.s, 10), grade = String(req.query.g || ""), dt = String(req.query.t || ""), k = String(req.query.k || "");
    // signed snapshot: frozen forever, verifiable, not re-scanned
    if (host && Number.isFinite(score) && grade && dt && k && k === badgeSign(host, score, grade, dt)) {
      return res.send(badgeSvg(host, score, grade, dt));
    }
    // unsigned request: scan live so the badge is never a lie, but do not pretend it is a snapshot
    const site = normalizeUrl(host || String(req.query.d || ""));
    if (!site) return res.send(badgeSvg("specularis", 0, "?", ""));
    const r = await scoreSnapshot(site);
    res.set("Cache-Control", "public, max-age=3600");
    // A site that refused us outright has no score. Say so on the badge rather
    // than rendering "null of 100", which reads as broken and scores nobody.
    if (r.inconclusive || !Number.isFinite(r.total)) {
      return res.send(badgeSvg(site.host, null, "?", ""));
    }
    return res.send(badgeSvg(site.host, r.total, r.grade, new Date().toISOString().slice(0, 7)));
  } catch (e) {
    return res.send(badgeSvg("unavailable", 0, "?", ""));
  }
});


// ---- Benchmarks: well-known sites, scored with the same scan, cached 24h ----
// We deliberately do NOT rank ourselves here. This list scores three on-site
// checks with a ceiling we built our own site to hit, so our 100 would top the
// table while our full five-pillar audit puts the same domain at 77. Publishing
// the flattering number next to everyone else's is not a benchmark, it is an ad.
// The honest self-score is stated in the note under the table instead.
const BENCH_LIST = [
  // Real estate — the niche the metro studies cover
  { d: "compass.com", cat: "Real estate" },
  { d: "redfin.com", cat: "Real estate" },
  { d: "realtor.com", cat: "Real estate" },
  { d: "remax.com", cat: "Real estate" },
  { d: "coldwellbanker.com", cat: "Real estate" },
  { d: "century21.com", cat: "Real estate" },
  { d: "sothebysrealty.com", cat: "Real estate" },
  { d: "douglaselliman.com", cat: "Real estate" },
  { d: "corcoran.com", cat: "Real estate" },
  { d: "kw.com", cat: "Real estate" },

  // Software and tools
  { d: "stripe.com", cat: "Software" },
  { d: "notion.so", cat: "Software" },
  { d: "shopify.com", cat: "Software" },
  { d: "hubspot.com", cat: "Software" },
  { d: "squarespace.com", cat: "Software" },
  { d: "salesforce.com", cat: "Software" },
  { d: "slack.com", cat: "Software" },
  { d: "dropbox.com", cat: "Software" },
  { d: "atlassian.com", cat: "Software" },
  { d: "figma.com", cat: "Software" },
  { d: "canva.com", cat: "Software" },
  { d: "mailchimp.com", cat: "Software" },
  { d: "webflow.com", cat: "Software" },
  { d: "wix.com", cat: "Software" },
  { d: "asana.com", cat: "Software" },
  { d: "intercom.com", cat: "Software" },
  { d: "twilio.com", cat: "Software" },
  { d: "github.com", cat: "Software" },
  { d: "zendesk.com", cat: "Software" },
  { d: "calendly.com", cat: "Software" },

  // Publishers and reference
  { d: "wikipedia.org", cat: "Reference" },
  { d: "nytimes.com", cat: "Publishing" },
  { d: "forbes.com", cat: "Publishing" },
  { d: "techcrunch.com", cat: "Publishing" },
  { d: "theverge.com", cat: "Publishing" },

  // Consumer and commerce
  { d: "etsy.com", cat: "Commerce" },
  { d: "wayfair.com", cat: "Commerce" },
  { d: "chewy.com", cat: "Commerce" },
  { d: "doordash.com", cat: "Commerce" },
  { d: "expedia.com", cat: "Travel" },
  { d: "booking.com", cat: "Travel" },
  { d: "target.com", cat: "Commerce" },
  { d: "bestbuy.com", cat: "Commerce" },

  // Finance
  { d: "paypal.com", cat: "Finance" },
  { d: "coinbase.com", cat: "Finance" },
  { d: "robinhood.com", cat: "Finance" },
  { d: "fidelity.com", cat: "Finance" },
];
const BENCH = { at: 0, rows: [], skipped: 0, busy: false, progress: 0, startedAt: 0 };

// Small pool: polite to the targets, but 50 sites sequentially takes too long to warm.
const mapPool = async (items, n, fn) => {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k]); }
  }));
  return out;
};

const refreshBenchmarks = async () => {
  if (BENCH.busy) return;
  BENCH.busy = true;
  try {
    BENCH.startedAt = Date.now(); BENCH.progress = 0;
    // Concurrency 1: each site costs two calls to a rate-limited search API, and
    // anything higher turns the whole rebuild into a 429 storm that never lands.
    const settled = await mapPool(BENCH_LIST, 1, async (entry) => {
      try {
        const site = normalizeUrl(entry.d);
        if (!site) return null;
        // Leave headroom for real visitors: the rebuild is never urgent.
        await new Promise(r => setTimeout(r, 4000));
        const cite = await getCitationSignal(site);
        const r = await scoreSnapshot(site, cite);
        BENCH.progress++;
        if (r.inconclusive) return null;  // we were blocked, not the AI. Not a finding, do not publish.
        return {
          host: site.host.replace(/^www\./, ""),
          cat: entry.cat,
          us: !!entry.us,
          total: r.total,
          grade: r.grade,
          blocked: (r.named || []).length > 0 || r.starBlocked,
        };
      } catch (e) { return null; }
    });
    const rows = settled.filter(Boolean);
    if (rows.length) {
      // Honest sort, every row on the same footing. No pinning.
      BENCH.rows = rows.sort((a, b) => b.total - a.total || a.host.localeCompare(b.host));
      BENCH.skipped = BENCH_LIST.length - rows.length;
      BENCH.at = Date.now();
    }
  } finally { BENCH.busy = false; }
};

// Opt-in only (BENCHMARKS=on). A rebuild walks all 47 sites and makes ~470 outbound
// fetches — robots, homepage under several bot UAs, llms.txt, sitemap, plus Wikipedia
// and HN lookups. Nothing paid is involved: refreshBenchmarks calls getCitationSignal
// with paid=false, so no engine or search API is touched (the old "~94 engine calls"
// note described the paid path, which this is not). The cost is our own bandwidth, and
// it was never idle: ~400 MB/day egress measured over two quiet 48h windows, which held
// the container permanently awake and made Railway app sleep impossible — the whole
// $4.20/mo of this service. Rebuild on demand instead:
//   POST /api/benchmarks/refresh?k=$DASHBOARD_KEY
// Note the rows live in memory only, so a restart empties them until a refresh is run.
const BENCHMARKS_AUTO = process.env.BENCHMARKS === "on";
if (BENCHMARKS_AUTO) {
  setTimeout(() => { refreshBenchmarks().catch(() => {}); }, 20000);
  setInterval(() => { refreshBenchmarks().catch(() => {}); }, 30 * 86400000);
}

// Manual rebuild, same key as /dashboard. Returns immediately; poll /api/benchmarks
// for progress rather than holding the request open for the length of a full pass.
app.post("/api/benchmarks/refresh", (req, res) => {
  const key = process.env.DASHBOARD_KEY || "";
  if (!key || req.query.k !== key) return res.status(401).json({ error: "Unauthorized" });
  if (BENCH.busy) return res.json({ ok: true, already_running: true, progress: BENCH.progress });
  refreshBenchmarks().catch(() => {});
  res.json({ ok: true, started: true, sites: BENCH_LIST.length });
});

app.get("/api/benchmarks", (_req, res) => {
  try {
    // Deliberately does NOT trigger a rebuild. The refresh is a scheduled job, and
    // letting a page view start one meant a visitor's own scan then queued behind
    // 47 benchmark sites on the same rate-limited API.
    const scores = BENCH.rows.map(r => r.total).sort((a, b) => a - b);
    const med = scores.length ? scores[Math.floor(scores.length / 2)] : null;
    res.set("Cache-Control", "public, max-age=3600");
    res.json({
      rows: BENCH.rows,
      median: med,
      scanned: BENCH.rows.length,
      skipped: BENCH.skipped,
      building: !BENCH.rows.length,
      progress: BENCH.busy ? BENCH.progress + " of " + BENCH_LIST.length : null,
      checked: BENCH.at ? new Date(BENCH.at).toISOString().slice(0, 10) : null,
    });
  } catch (e) { res.status(500).json({ rows: [] }); }
});

// Add-ons tab switcher — embedded by URL on the pricing section (interactive)
app.get("/addons-switcher", (_req, res) => {
  if (!ADDONS_SWITCHER_HTML) return res.status(404).send("Not found");
  res.type("html").send(ADDONS_SWITCHER_HTML);
});

// Animated stats bar — count-up numbers on scroll-in (embedded by URL)
app.get("/stats-bar", (_req, res) => {
  if (!STATS_BAR_HTML) return res.status(404).send("Not found");
  res.type("html").send(STATS_BAR_HTML);
});

// Deep audit API — key-gated, expensive, for prospect meetings and signing baselines
app.get("/api/deep-scan", async (req, res) => {
  if (!deepAuthorised(req)) return res.status(401).json({ error: "Unauthorized" });
  const site = normalizeUrl(String(req.query.d || ""));
  if (!site) return res.status(400).json({ error: "Give me a domain" });
  try {
    const bare = site.host.replace(/^www\./, "");

    // 1) the normal five-signal scan, plus a forced-fresh citation read
    const cite = await getCitationSignal(site, true, true, true);   // paid + wide: ten questions
    const base = await scoreSnapshot(site, cite);
    if (base.inconclusive) return res.json({ inconclusive: true, host: bare, error: base.inconclusiveReason });

    // 2) does the whole site let crawlers in, or only the front door?
    const urls = await pagesFromSitemap(site, 25);   // deep: real coverage, not a spot check
    const pages = [];
    for (const u of urls) { pages.push(await probePage(u)); }   // sequential: polite
    const blockedPages = pages.filter(p => p.refused);
    const deadPages = pages.filter(p => p.dead);
    const thinPages = pages.filter(p => p.thin);

    // 3) reuse the query set the scan already ran and paid for, rather than
    //    re-querying the same engine for the same answers.
    const runs = (cite && cite.runs) ? cite.runs.slice() : [];
    // Same long-tail suggestions the emailed report gets, so both documents read alike.
    const deepProfile = await siteProfile(site).catch(() => null);

    // 4) who keeps getting cited instead — this is the target list
    const freq = new Map();
    runs.forEach(run => run.cited.forEach(c => {
      if (c.you) return;
      freq.set(c.host, (freq.get(c.host) || 0) + 1);
    }));
    const competitors = [...freq.entries()].sort((a, b) => b[1] - a[1])
      .slice(0, 20).map(([host, n]) => ({
        host, citedIn: n, ofQueries: runs.length,
        type: classifySource("https://" + host),
        joinable: isJoinable(host),
      }));
    // The two lists a prospect actually needs: places to get into, and rivals to outrank.
    const targets = competitors.filter(c => c.joinable);
    const rivals = competitors.filter(c => !c.joinable);

    const citedQueries = runs.filter(r => r.named > 0 || r.answerNamed).length;

    const payload = {
      host: bare,
      measuredAt: new Date().toISOString(),
      proxy: PROXY_URL ? "residential" : "datacenter",
      total: base.total, grade: base.grade,
      pillars: base.pillars, pillarMax: base.pillarMax,
      siteWide: {
        pagesTested: pages.length,
        pagesBlocked: blockedPages.length,
        pagesDead: deadPages.length,
        pagesThin: thinPages.length,
        homepageOnlyWouldHaveMissed: blockedPages.length > 0 && pages[0] && pages[0].served,
        deadUrls: deadPages.map(p => p.url).slice(0, 10),
        pages,
      },
      citation: { queriesTested: runs.length, queriesWhereCited: citedQueries, runs },
      quickWins: quickWins(base, citationDetail(cite)),
      suggested: (() => {
        const m = deepProfile ? buyerQueryMatrix(deepProfile) : [];
        return m.filter(q => q.tier === "longtail").sort((x, y) => y.ease - x.ease)
                .slice(0, 5).map(q => ({ query: q.query, why: q.why }));
      })(),
      competitors, targets, rivals,
      byStage: (() => {
        const g = {};
        runs.forEach(r => { const k = r.stage || "other";
          g[k] = g[k] || { tested: 0, cited: 0, namedInAnswer: 0 }; g[k].tested++;
          if (r.named > 0 || r.answerNamed) g[k].cited++;
          if (r.answerNamed) g[k].namedInAnswer++; });
        return g;
      })(),
      freshness: { daysSinceUpdate: base.daysSinceUpdate, datedItems: base.datedItems, sitemapUrls: base.sitemapUrls },
    };
    payload.analysis = await deepAnalysis(payload).catch(() => null);
    payload.baseline = String(req.query.save || "1") === "0"
      ? { saved: false, reason: "skipped" }
      : await saveDeepBaseline(payload);
    // The link you actually send. Absolute, so it can be pasted straight into an email.
    if (payload.baseline && payload.baseline.shareUrl) {
      const base = (req.headers["x-forwarded-proto"] || req.protocol || "https") + "://" + req.get("host");
      payload.shareUrl = base + payload.baseline.shareUrl;
    }
    res.json(payload);
  } catch (e) { res.status(500).json({ error: "deep scan failed: " + String(e).slice(0, 160) }); }
});

// Private deep-audit page. Key-gated, noindex, meant to be opened in a prospect
// meeting or sent to someone who has booked one.
// A key in the query string ends up in browser history, bookmarks, server logs
// and anything screen-shared during a meeting. Unlock once, hold a signed
// httpOnly cookie, and keep the bookmark clean.
const DEEP_COOKIE = "spec_deep";
const deepToken = () =>
  createHmac("sha256", BADGE_SECRET).update("deep-session|" + DEEP_KEY).digest("base64url").slice(0, 32);

const readCookie = (req, name) => {
  const raw = req.headers.cookie || "";
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return "";
};

// Either proof is accepted: the cookie, or ?k= for anything already scripted
// against this endpoint.
const deepAuthorised = (req) => {
  if (!DEEP_KEY) return true;
  if (String(req.query.k || "") === DEEP_KEY) return true;
  return readCookie(req, DEEP_COOKIE) === deepToken();
};

const setDeepCookie = (res) =>
  res.cookie
    ? res.cookie(DEEP_COOKIE, deepToken(), { httpOnly: true, secure: true, sameSite: "lax", maxAge: 30 * 864e5 })
    : res.set("Set-Cookie", DEEP_COOKIE + "=" + deepToken() +
        "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=" + 30 * 86400);

const UNLOCK_HTML = `<!doctype html><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Specularis</title>
<style>body{background:#0d0e12;color:#e8eaee;font:16px/1.6 -apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;
display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0}
form{width:min(400px,90vw)}h1{font-size:20px;margin:0 0 6px}p{color:#8c919b;font-size:14px;margin:0 0 18px}
input{width:100%;box-sizing:border-box;background:transparent;border:1px solid #2a2d35;border-radius:8px;
padding:12px 14px;color:#e8eaee;font:inherit;font-size:15px}
button{margin-top:12px;width:100%;background:#2467E3;color:#fff;border:0;border-radius:8px;padding:12px;
font:inherit;font-weight:600;cursor:pointer}.e{color:#e8705c;font-size:13px;margin-top:10px}</style>
<form method="POST" action="/deep/unlock">
<h1>Deep audit</h1><p>Private tool. Unlock once on this device.</p>
<input type="password" name="key" placeholder="Access key" autofocus autocomplete="current-password">
<button type="submit">Unlock</button>__ERR__</form>`;

app.post("/deep/unlock", express.urlencoded({ extended: false }), (req, res) => {
  const given = String((req.body && req.body.key) || "");
  if (!DEEP_KEY || given !== DEEP_KEY) {
    return res.status(401).type("html").send(UNLOCK_HTML.replace("__ERR__", '<div class="e">That key was not accepted.</div>'));
  }
  setDeepCookie(res);
  res.redirect(302, "/deep");
});

// The shared report. No key, no domain input, no way to run a scan - it renders
// one saved audit and nothing else. Signature is verified before Notion is touched,
// so a bad link costs nothing.
app.get("/r/:id", async (req, res) => {
  try {
    const id = String(req.params.id || "");
    if (!/^[0-9a-fA-F-]{32,40}$/.test(id)) return res.status(404).send("Not found");
    if (shareSig(id) !== String(req.query.t || "")) return res.status(401).send("This link is not valid.");
    if (!NOTION_TOKEN) return res.status(503).send("Reports are not available right now.");
    const payload = await readSharePayload(id);
    if (!payload) return res.status(404).send("That report is no longer available.");
    if (!DEEP_HTML) return res.status(404).send("Not found");
    const inject = "<script>window.__REPORT__ = " +
      JSON.stringify(payload).replace(/</g, "\\u003c") + ";</script>";
    res.set("X-Robots-Tag", "noindex, nofollow").type("html")
       .send(DEEP_HTML.replace("</head>", inject + "</head>"));
  } catch (e) { res.status(500).send("Could not load that report."); }
});

// Temporary diagnostic: every Anthropic call fails fast and each caller swallows
// the error and falls back, so the surface message ("is ANTHROPIC_API_KEY set?")
// is a guess. This returns the upstream status and body verbatim. Key-gated.
app.get("/api/diag/anthropic", async (req, res) => {
  if (!deepAuthorised(req)) return res.status(401).json({ error: "Unauthorized" });
  const out = { keyPresent: !!ANTHROPIC_API_KEY, keyLength: (ANTHROPIC_API_KEY || "").length,
                keyPrefix: (ANTHROPIC_API_KEY || "").slice(0, 7) };
  for (const model of ["claude-haiku-4-5-20251001", "claude-haiku-4-5", "claude-sonnet-5"]) {
    const t0 = Date.now();
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
        body: JSON.stringify({ model, max_tokens: 16, messages: [{ role: "user", content: "Reply with the single word: ok" }] }),
      });
      const body = await r.text();
      out[model] = { status: r.status, ms: Date.now() - t0, body: body.slice(0, 300) };
    } catch (e) { out[model] = { threw: String(e).slice(0, 200), ms: Date.now() - t0 }; }
  }
  res.json(out);
});

app.get("/deep", (req, res) => {
  if (!deepAuthorised(req)) return res.status(401).type("html").send(UNLOCK_HTML.replace("__ERR__", ""));
  // Arriving with ?k= exchanges it for the cookie so the key stops travelling in URLs.
  if (String(req.query.k || "") === DEEP_KEY) { setDeepCookie(res); return res.redirect(302, "/deep"); }
  if (!DEEP_HTML) return res.status(404).send("Not found");
  res.set("X-Robots-Tag", "noindex, nofollow").type("html").send(DEEP_HTML);
});

// Internal client results dashboard — password-gated via ?k= or DASHBOARD_KEY env
app.get("/dashboard", (req, res) => {
  const key = process.env.DASHBOARD_KEY || "";
  if (key && req.query.k !== key) return res.status(401).send("Unauthorized");
  if (!DASHBOARD_HTML) return res.status(404).send("Not found");
  res.type("html").send(DASHBOARD_HTML);
});

// "What we do" service cards with platform badges
app.get("/what-we-do", (_req, res) => {
  if (!WHAT_WE_DO_HTML) return res.status(404).send("Not found");
  res.type("html").send(WHAT_WE_DO_HTML);
});

// "The Gap" section — branded-vs-discovery. Embedded by URL on the Framer homepage.
app.get("/gap-section", (_req, res) => {
  if (!GAP_SECTION_HTML) return res.status(404).send("Not found");
  res.type("html").send(GAP_SECTION_HTML);
});

// Schema v3 served as PLAIN TEXT so it can be selected and copied verbatim
app.get("/schema-v3.txt", (_req, res) => {
  if (!SCHEMA_V3_TXT) return res.status(404).send("Not found");
  res.type("text/plain; charset=utf-8").send(SCHEMA_V3_TXT);
});

// Ora-style audit report v2 (goal-framed, with badge export)
app.get("/report-v2", (_req, res) => {
  if (!REPORT_V2_HTML) return res.status(404).send("Not found");
  res.type("html").send(REPORT_V2_HTML);
});

// Social-proof result card (screenshot for LinkedIn)
app.get("/proof-card", (_req, res) => {
  if (!PROOF_CARD_HTML) return res.status(404).send("Not found");
  res.type("html").send(PROOF_CARD_HTML);
});

// Pricing plan switcher (Local / Enterprise) — embedded by URL
app.get("/pricing-switcher", (_req, res) => {
  if (!PRICING_SWITCHER_HTML) return res.status(404).send("Not found");
  res.type("html").send(PRICING_SWITCHER_HTML);
});

// Brand assets (used as schema logo/image URLs)
app.get("/assets/specularis-logo.png", (_req, res) => {
  if (!LOGO_PNG) return res.status(404).send("Not found");
  res.type("png").set("Cache-Control", "public, max-age=86400").send(LOGO_PNG);
});
app.get("/assets/adev-headshot.png", (_req, res) => {
  if (!HEADSHOT_PNG) return res.status(404).send("Not found");
  res.type("png").set("Cache-Control", "public, max-age=86400").send(HEADSHOT_PNG);
});
app.get("/assets/mineral-cover.png", (_req, res) => { if (!MINERAL_COVER_PNG) return res.status(404).send("Not found"); res.type("png").set("Cache-Control","public, max-age=86400").send(MINERAL_COVER_PNG); });
app.get("/assets/mineral-cover-alt.png", (_req, res) => { if (!MINERAL_COVER_ALT_PNG) return res.status(404).send("Not found"); res.type("png").set("Cache-Control","public, max-age=86400").send(MINERAL_COVER_ALT_PNG); });

app.post("/mcp", async (req, res) => {
  const server = buildServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => { transport.close(); server.close(); });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (e) {
    if (!res.headersSent) res.status(500).json({ jsonrpc: "2.0", error: { code: -32603, message: "Internal server error" }, id: null });
  }
});

// stateless server: GET/DELETE not supported
const methodNotAllowed = (_req, res) => res.status(405).json({ jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed." }, id: null });
app.get("/mcp", methodNotAllowed);
app.delete("/mcp", methodNotAllowed);

if (BENCHMARKS_AUTO) setTimeout(() => { refreshBenchmarks().catch(() => {}); }, 8000);
app.listen(PORT, () => console.log(`Specularis MCP server listening on :${PORT} (POST /mcp)`));
// deploy nudge 20260914T171208Z
// deploy nudge 20260915T180527Z
