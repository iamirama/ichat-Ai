import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

// GET /api/conversations — list all chats (for history sidebar)
export async function GET() {
  try {
    const conversations = await prisma.conversation.findMany({
      orderBy: { lastMessageAt: "desc" },
      select: {
        id: true,
        title: true,
        modelId: true,
        totalTokensIn: true,
        totalTokensOut: true,
        lastMessageAt: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { messages: true } },
      },
    });
    return NextResponse.json(conversations);
  } catch (error) {
    console.error("[conversations GET]", error);
    return NextResponse.json(
      { error: "Failed to load conversations" },
      { status: 500 }
    );
  }
}

// POST /api/conversations — create new chat
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { title, modelId, systemPrompt } = body;

    const conversation = await prisma.conversation.create({
      data: {
        title: title || "گفتگوی جدید",
        modelId: modelId || null,
        systemPrompt: systemPrompt || null,
      },
    });

    return NextResponse.json(conversation, { status: 201 });
  } catch (error) {
    console.error("[conversations POST]", error);
    return NextResponse.json(
      { error: "Failed to create conversation" },
      { status: 500 }
    );
  }
}
