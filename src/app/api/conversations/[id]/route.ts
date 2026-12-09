import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

type Params = { params: Promise<{ id: string }> };

// GET /api/conversations/:id — full conversation with messages + tool calls
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
          include: {
            toolCalls: { orderBy: { createdAt: "asc" } },
            attachments: true,
          },
        },
        toolCalls: {
          where: { messageId: null }, // orphan / parallel tools if any
          orderBy: { createdAt: "asc" },
        },
        attachments: {
          where: { messageId: null },
        },
      },
    });

    if (!conversation) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json(conversation);
  } catch (error) {
    console.error("[conversation GET]", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}

// PATCH /api/conversations/:id — update title, model, tokens, summary (compaction)
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const body = await req.json();

    const allowed = [
      "title",
      "modelId",
      "systemPrompt",
      "totalTokensIn",
      "totalTokensOut",
      "summary",
      "compactedAt",
      "lastMessageAt",
    ] as const;

    const data: Record<string, unknown> = {};
    for (const key of allowed) {
      if (key in body) data[key] = body[key];
    }

    const updated = await prisma.conversation.update({
      where: { id },
      data,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("[conversation PATCH]", error);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

// DELETE /api/conversations/:id
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    await prisma.conversation.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[conversation DELETE]", error);
    return NextResponse.json({ error: "Failed to delete" }, { status: 500 });
  }
}
