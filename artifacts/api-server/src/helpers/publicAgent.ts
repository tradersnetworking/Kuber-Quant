import type { Express, Request, Response } from "express";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { createRateLimitStore } from "./redisRateLimitStore";

const MCP_PROTOCOL = "2025-06-18";
const SERVER_INFO = { name: "kuberquant", title: "Kuber Quant", version: "1.0.0" };

const PUBLIC_PAGES = [
  { path: "/", title: "Home", summary: "Platform overview for algorithmic trading, copy trading, EA strategies, investment plans, and staking." },
  { path: "/about", title: "About", summary: "Company overview for Kuber Quant." },
  { path: "/contact", title: "Contact", summary: "Public support email, Telegram, and contact page." },
  { path: "/privacy-policy", title: "Privacy Policy", summary: "How Kuber Quant handles personal information." },
  { path: "/terms-of-service", title: "Terms of Service", summary: "Terms that apply to use of the platform." },
  { path: "/risk-disclosure", title: "Risk Disclosure", summary: "Trading and investment risk information." },
  { path: "/cookie-policy", title: "Cookie Policy", summary: "How cookies are used on the website." },
  { path: "/aml-policy", title: "AML Policy", summary: "Anti-money-laundering policy summary." },
] as const;

const PAGE_MARKDOWN: Record<string, string> = {
  "/": [
    "# Kuber Quant",
    "",
    "Kuber Quant is a trading technology platform for MetaTrader 4 and MetaTrader 5. Public services include algorithmic trading strategies, copy trading, Expert Advisor strategies, investment plans, and staking.",
    "",
    "Trading and investing involve risk of loss. Past or illustrative results do not predict future results.",
    "",
    "Contact: https://kuberquant.com/contact or support@kuberquant.com.",
  ].join("\n"),
  "/about": [
    "# About Kuber Quant",
    "",
    "Kuber Quant provides algorithmic execution, copy trading, Expert Advisor strategies, and account plans for investors using MetaTrader.",
    "",
    "Public contact: https://kuberquant.com/contact",
  ].join("\n"),
  "/contact": [
    "# Contact Kuber Quant",
    "",
    "- Email: support@kuberquant.com",
    "- Telegram: https://t.me/KuberQuantSupport",
    "- Contact page: https://kuberquant.com/contact",
    "",
    "Account, wallet, and staff pages require a login. Public questions can be sent to the support email.",
  ].join("\n"),
  "/privacy-policy": "# Privacy Policy\n\nRead the privacy policy at https://kuberquant.com/privacy-policy.",
  "/terms-of-service": "# Terms of Service\n\nRead the terms at https://kuberquant.com/terms-of-service.",
  "/risk-disclosure": "# Risk Disclosure\n\nTrading involves substantial risk of loss. Read https://kuberquant.com/risk-disclosure.",
  "/cookie-policy": "# Cookie Policy\n\nRead the cookie policy at https://kuberquant.com/cookie-policy.",
  "/aml-policy": "# AML Policy\n\nRead the AML policy at https://kuberquant.com/aml-policy.",
};

type Tool = {
  name: string;
  title: string;
  description: string;
  inputSchema: object;
  run: (args: Record<string, unknown>) => unknown;
};

const TOOLS: Tool[] = [
  {
    name: "get_contact",
    title: "Get contact details",
    description: "Return the public contact details for Kuber Quant.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    run: () => ({
      name: "Kuber Quant",
      email: "support@kuberquant.com",
      telegram: "https://t.me/KuberQuantSupport",
      contactPage: "https://kuberquant.com/contact",
      website: "https://kuberquant.com",
    }),
  },
  {
    name: "list_public_pages",
    title: "List public pages",
    description: "List public Kuber Quant pages that can be read without signing in.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    run: () => PUBLIC_PAGES.map((page) => ({ ...page, url: `https://kuberquant.com${page.path === "/" ? "/" : page.path}` })),
  },
  {
    name: "read_public_page",
    title: "Read a public page",
    description: "Read a public Kuber Quant page as Markdown. Use a path such as /, /about, /contact, or /risk-disclosure.",
    inputSchema: {
      type: "object",
      properties: { path: { type: "string", description: "Public site path starting with /" } },
      required: ["path"],
      additionalProperties: false,
    },
    run: (args) => {
      const path = normalizePublicPath(String(args.path ?? "/"));
      const markdown = PAGE_MARKDOWN[path];
      if (!markdown) {
        throw Object.assign(new Error("Only public page paths are allowed"), { code: -32602 });
      }
      return markdown;
    },
  },
  {
    name: "get_platform_overview",
    title: "Platform overview",
    description: "Summarize what Kuber Quant offers and where to read the risk disclosure.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    run: () => ({
      name: "Kuber Quant",
      website: "https://kuberquant.com",
      services: ["Algorithmic trading", "Copy trading", "EA strategies", "Investment plans", "Staking"],
      platforms: ["MetaTrader 4", "MetaTrader 5"],
      accountRequiredForPlatform: true,
      riskDisclosure: "https://kuberquant.com/risk-disclosure",
      contact: "https://kuberquant.com/contact",
      note: "Trading involves risk of loss. Illustrative figures on the homepage are not a promise of future results.",
    }),
  },
];

function normalizePublicPath(path: string): string {
  let value = path.split("?")[0].split("#")[0] || "/";
  if (!value.startsWith("/")) value = `/${value}`;
  if (value.length > 1 && value.endsWith("/")) value = value.slice(0, -1);
  return value;
}

function siteUrl(req: Request): string {
  const configured = (process.env.APP_URL || "").replace(/\/$/, "");
  if (configured) return configured;
  const host = String(req.get("x-forwarded-host") || req.get("host") || "kuberquant.com");
  const proto = String(req.get("x-forwarded-proto") || req.protocol || "https");
  return `${proto}://${host}`;
}

function serverCard(req: Request) {
  const origin = siteUrl(req);
  const endpoint = `${origin}/mcp`;
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
    version: "1.0",
    protocolVersion: MCP_PROTOCOL,
    name: SERVER_INFO.name,
    title: SERVER_INFO.title,
    serverInfo: SERVER_INFO,
    description: "Read-only tools for Kuber Quant contact details, public pages, and platform overview.",
    websiteUrl: origin,
    documentationUrl: `${origin}/llms.txt`,
    endpoint,
    transport: { type: "streamable-http", endpoint: "/mcp", url: endpoint },
    remotes: [{ type: "streamable-http", url: endpoint }],
    capabilities: { tools: { listChanged: false } },
    authentication: { required: false },
    tools: TOOLS.map(({ name, title, description, inputSchema }) => ({ name, title, description, inputSchema })),
  };
}

function rpcResult(id: unknown, result: unknown) {
  return { jsonrpc: "2.0", id, result };
}

function rpcError(id: unknown, code: number, message: string) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

function handleRpc(msg: any) {
  if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return rpcError(msg?.id, -32600, "Invalid request");
  }
  const isNotification = msg.id === undefined;
  switch (msg.method) {
    case "initialize":
      return rpcResult(msg.id, {
        protocolVersion: typeof msg.params?.protocolVersion === "string" ? msg.params.protocolVersion : MCP_PROTOCOL,
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: "Read-only Kuber Quant tools. Use get_contact, list_public_pages, read_public_page, or get_platform_overview.",
      });
    case "notifications/initialized":
    case "initialized":
      return isNotification ? null : rpcResult(msg.id, {});
    case "ping":
      return rpcResult(msg.id, {});
    case "tools/list":
      return rpcResult(msg.id, {
        tools: TOOLS.map(({ name, title, description, inputSchema }) => ({ name, title, description, inputSchema })),
      });
    case "tools/call": {
      const tool = TOOLS.find((item) => item.name === msg.params?.name);
      if (!tool) return rpcError(msg.id, -32602, `Unknown tool: ${msg.params?.name}`);
      try {
        const out = tool.run((msg.params?.arguments ?? {}) as Record<string, unknown>);
        return rpcResult(msg.id, {
          content: [{ type: "text", text: typeof out === "string" ? out : JSON.stringify(out, null, 2) }],
          isError: false,
        });
      } catch (err: any) {
        if (err?.code === -32602) return rpcError(msg.id, -32602, err.message);
        return rpcResult(msg.id, { content: [{ type: "text", text: "The tool failed." }], isError: true });
      }
    }
    default:
      if (isNotification) return null;
      return rpcError(msg.id, -32601, `Method not found: ${msg.method}`);
  }
}

const mcpLimiter = rateLimit({
  windowMs: 60_000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRateLimitStore("rl:mcp:"),
  keyGenerator: (req) => ipKeyGenerator(req.ip || "unknown"),
  message: { error: "Too many requests, please try again later." },
});

function sendCard(req: Request, res: Response) {
  res
    .set("Cache-Control", "public, max-age=3600")
    .set("Access-Control-Allow-Origin", "*")
    .type("application/json")
    .json(serverCard(req));
}

export function mountPublicAgentRoutes(app: Express) {
  app.get(["/.well-known/mcp/server-card.json", "/.well-known/mcp.json"], sendCard);

  app.options("/mcp", (_req, res) => {
    res
      .set({
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
        "Access-Control-Allow-Headers": "content-type, accept, mcp-protocol-version, mcp-session-id",
      })
      .status(204)
      .end();
  });

  app.get("/mcp", (_req, res) => {
    res.status(405).set("Allow", "POST").set("Access-Control-Allow-Origin", "*").json(rpcError(null, -32000, "Use POST with JSON-RPC 2.0."));
  });

  app.post("/mcp", mcpLimiter, async (req, res) => {
    res.set("Access-Control-Allow-Origin", "*").set("Cache-Control", "no-store");
    const body = req.body;
    const batch = Array.isArray(body);
    const msgs = batch ? body : [body];
    if (!msgs.length || msgs.length > 10) {
      res.status(400).json(rpcError(null, -32600, "Batch too large (max 10)"));
      return;
    }
    const out = msgs.map(handleRpc).filter(Boolean);
    if (!out.length) {
      res.status(202).end();
      return;
    }
    res.json(batch ? out : out[0]);
  });
}
