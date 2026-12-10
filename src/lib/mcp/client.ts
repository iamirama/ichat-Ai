/**
 * Real MCP client helpers using official SDK.
 * Runs on the server (API routes) — not in the browser.
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";

export type McpConnectInput = {
  transport: "http" | "sse" | "stdio";
  url?: string;
  headers?: Record<string, string>;
  command?: string;
  args?: string;
};

export type McpToolInfo = {
  name: string;
  description?: string;
  inputSchema?: unknown;
};

function parseHeaders(raw?: string | Record<string, string>): Record<string, string> | undefined {
  if (!raw) return undefined;
  if (typeof raw === "object") return raw;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return parsed as Record<string, string>;
  } catch {
    /* ignore */
  }
  return undefined;
}

/** Basic SSRF guard for free-tier safety */
export function assertSafeUrl(urlStr: string): URL {
  let u: URL;
  try {
    u = new URL(urlStr);
  } catch {
    throw new Error("آدرس URL نامعتبر است");
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new Error("فقط http و https مجاز است");
  }
  const host = u.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    host.startsWith("169.254.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  ) {
    // Allow localhost only in development
    if (process.env.NODE_ENV === "production" && (host === "localhost" || host === "127.0.0.1")) {
      throw new Error("در production اتصال به localhost مجاز نیست");
    }
  }
  return u;
}

export async function connectAndListTools(input: McpConnectInput): Promise<{
  tools: McpToolInfo[];
  resources: Array<{ uri: string; name?: string; description?: string }>;
  prompts: Array<{ name: string; description?: string }>;
  serverVersion?: string;
  transportUsed: "http" | "sse";
}> {
  if (input.transport === "stdio") {
    throw new Error(
      "STDIO روی Vercel/سرورلس پشتیبانی نمی‌شود. از HTTP یا SSE استفاده کنید."
    );
  }
  if (!input.url) throw new Error("URL سرور MCP الزامی است");

  const baseUrl = assertSafeUrl(input.url);
  const headers = parseHeaders(input.headers as string | Record<string, string> | undefined);

  // Prefer Streamable HTTP, fall back to SSE
  let lastError: unknown;

  // 1) Streamable HTTP
  try {
    const client = new Client({ name: "mcp-ai-workspace", version: "1.0.0" });
    const transport = new StreamableHTTPClientTransport(baseUrl, {
      requestInit: headers ? { headers } : undefined,
    });
    await client.connect(transport);
    const result = await collectCapabilities(client, "http");
    try {
      await client.close();
    } catch {
      /* ignore */
    }
    return result;
  } catch (e) {
    lastError = e;
  }

  // 2) Legacy SSE
  try {
    const client = new Client({ name: "mcp-ai-workspace", version: "1.0.0" });
    const transport = new SSEClientTransport(baseUrl, {
      requestInit: headers ? { headers } : undefined,
    });
    await client.connect(transport);
    const result = await collectCapabilities(client, "sse");
    try {
      await client.close();
    } catch {
      /* ignore */
    }
    return result;
  } catch (e) {
    lastError = e;
  }

  const msg =
    lastError instanceof Error ? lastError.message : String(lastError ?? "unknown");
  throw new Error(`اتصال به MCP ناموفق: ${msg}`);
}

async function collectCapabilities(
  client: Client,
  transportUsed: "http" | "sse"
) {
  let tools: McpToolInfo[] = [];
  let resources: Array<{ uri: string; name?: string; description?: string }> = [];
  let prompts: Array<{ name: string; description?: string }> = [];

  try {
    const t = await client.listTools();
    tools = (t.tools || []).map((tool) => ({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
    }));
  } catch {
    /* server may not support tools */
  }

  try {
    const r = await client.listResources();
    resources = (r.resources || []).map((res) => ({
      uri: res.uri,
      name: res.name,
      description: res.description,
    }));
  } catch {
    /* optional */
  }

  try {
    const p = await client.listPrompts();
    prompts = (p.prompts || []).map((pr) => ({
      name: pr.name,
      description: pr.description,
    }));
  } catch {
    /* optional */
  }

  return { tools, resources, prompts, transportUsed };
}

export async function callMcpTool(input: {
  transport: "http" | "sse" | "stdio";
  url?: string;
  headers?: string | Record<string, string>;
  toolName: string;
  arguments?: Record<string, unknown>;
}): Promise<{
  content: unknown;
  isError?: boolean;
  transportUsed: "http" | "sse";
}> {
  if (input.transport === "stdio") {
    throw new Error("STDIO روی Vercel پشتیبانی نمی‌شود");
  }
  if (!input.url) throw new Error("URL الزامی است");

  const baseUrl = assertSafeUrl(input.url);
  const headers = parseHeaders(input.headers);

  async function run(transportType: "http" | "sse") {
    const client = new Client({ name: "mcp-ai-workspace", version: "1.0.0" });
    const transport =
      transportType === "http"
        ? new StreamableHTTPClientTransport(baseUrl, {
            requestInit: headers ? { headers } : undefined,
          })
        : new SSEClientTransport(baseUrl, {
            requestInit: headers ? { headers } : undefined,
          });
    await client.connect(transport);
    try {
      const result = await client.callTool({
        name: input.toolName,
        arguments: input.arguments ?? {},
      });
      return {
        content: result.content,
        isError: Boolean((result as { isError?: boolean }).isError),
        transportUsed: transportType,
      };
    } finally {
      try {
        await client.close();
      } catch {
        /* ignore */
      }
    }
  }

  try {
    return await run("http");
  } catch {
    return await run("sse");
  }
}
