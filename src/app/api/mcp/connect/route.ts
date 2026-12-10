import { NextRequest, NextResponse } from "next/server";
import { connectAndListTools } from "@/lib/mcp/client";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { transport, url, headers, command, args } = body;

    if (!transport) {
      return NextResponse.json({ error: "transport required" }, { status: 400 });
    }

    const result = await connectAndListTools({
      transport,
      url,
      headers,
      command,
      args,
    });

    return NextResponse.json({
      ok: true,
      ...result,
      toolCount: result.tools.length,
      resourceCount: result.resources.length,
      promptCount: result.prompts.length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Connection failed";
    console.error("[mcp/connect]", message);
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
