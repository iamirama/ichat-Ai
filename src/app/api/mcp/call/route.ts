import { NextRequest, NextResponse } from "next/server";
import { callMcpTool } from "@/lib/mcp/client";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { transport, url, headers, toolName, arguments: args } = body;

    if (!toolName) {
      return NextResponse.json({ error: "toolName required" }, { status: 400 });
    }

    const result = await callMcpTool({
      transport: transport || "http",
      url,
      headers,
      toolName,
      arguments: args || {},
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Tool call failed";
    console.error("[mcp/call]", message);
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
