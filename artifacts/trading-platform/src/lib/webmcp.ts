/** WebMCP: exposes read-only site tools to in-browser AI agents. */
type ToolResult = { content: { type: "text"; text: string }[] };

interface WebTool {
  name: string;
  description: string;
  inputSchema: object;
  annotations?: { readOnlyHint?: boolean };
  execute: (args: Record<string, unknown>) => Promise<ToolResult>;
}

const text = (value: unknown): ToolResult => ({
  content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }],
});

const PUBLIC_PAGES = [
  { path: "/", title: "Home" },
  { path: "/about", title: "About" },
  { path: "/contact", title: "Contact" },
  { path: "/privacy-policy", title: "Privacy Policy" },
  { path: "/terms-of-service", title: "Terms of Service" },
  { path: "/risk-disclosure", title: "Risk Disclosure" },
  { path: "/cookie-policy", title: "Cookie Policy" },
  { path: "/aml-policy", title: "AML Policy" },
];

function normalizePath(path: string): string {
  let value = path.split("?")[0].split("#")[0] || "/";
  if (!value.startsWith("/")) value = `/${value}`;
  if (value.length > 1 && value.endsWith("/")) value = value.slice(0, -1);
  return value;
}

const tools: WebTool[] = [
  {
    name: "get_contact",
    description: "Return the public contact details for Kuber Quant, including the contact page, support email, and Telegram.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
    async execute() {
      return text({
        name: "Kuber Quant",
        email: "support@kuberquant.com",
        telegram: "https://t.me/KuberQuantSupport",
        contactPage: `${location.origin}/contact`,
        website: location.origin,
      });
    },
  },
  {
    name: "list_public_pages",
    description: "List public Kuber Quant pages that can be read without signing in.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
    async execute() {
      return text(PUBLIC_PAGES.map((page) => ({ ...page, url: `${location.origin}${page.path === "/" ? "/" : page.path}` })));
    },
  },
  {
    name: "read_public_page",
    description: "Read a public Kuber Quant page. Pass a path such as /contact, /about, or /risk-disclosure.",
    inputSchema: {
      type: "object",
      properties: { path: { type: "string", description: "Public site path starting with /" } },
      required: ["path"],
    },
    annotations: { readOnlyHint: true },
    async execute(args) {
      const path = normalizePath(String(args.path ?? "/"));
      if (!PUBLIC_PAGES.some((page) => page.path === path)) {
        throw new Error("Use a public site path such as /contact or /about");
      }
      const response = await fetch(path, { headers: { accept: "text/html" } });
      if (!response.ok) throw new Error(`Request failed (${response.status})`);
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const title = doc.querySelector("title")?.textContent?.trim() || "Kuber Quant";
      const description = doc.querySelector('meta[name="description"]')?.getAttribute("content") || "";
      return text({ path, title, description, url: `${location.origin}${path}` });
    },
  },
  {
    name: "get_platform_overview",
    description: "Summarize Kuber Quant services and link the risk disclosure and contact page.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
    async execute() {
      return text({
        name: "Kuber Quant",
        services: ["Algorithmic trading", "Copy trading", "EA strategies", "Investment plans", "Staking"],
        platforms: ["MetaTrader 4", "MetaTrader 5"],
        riskDisclosure: `${location.origin}/risk-disclosure`,
        contact: `${location.origin}/contact`,
        note: "Trading involves risk of loss.",
      });
    },
  },
];

export function registerWebMcp() {
  const contexts = [(navigator as any).modelContext, (document as any).modelContext].filter(
    (context, index, all) => context && all.indexOf(context) === index,
  );
  for (const modelContext of contexts) {
    if (typeof modelContext.registerTool === "function") {
      for (const tool of tools) {
        try {
          Promise.resolve(modelContext.registerTool(tool)).catch(() => {});
        } catch {
          /* already registered or unsupported */
        }
      }
    } else if (typeof modelContext.provideContext === "function") {
      try {
        modelContext.provideContext({ tools });
      } catch {
        /* unsupported */
      }
    }
  }
}
