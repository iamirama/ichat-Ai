import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

type Params = { params: Promise<{ id: string }> };

// POST /api/conversations/:id/messages — add a message (+ optional tool calls)
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { id: conversationId } = await params;
    const body = await req.json();

    const {
      role,
      content,
      modelId,
      tokensIn,
      tokensOut,
      status = "complete",
      error,
      toolCalls, // optional array of { serverName, toolName, arguments, result, status, durationMs }
    } = body;

    if (!role || content === undefined) {
      return NextResponse.json(
        { error: "role and content are required" },
        { status: 400 }
      );
    }

    // Create message
    const message = await prisma.message.create({
      data: {
        conversationId,
        role,
        content,
        modelId: modelId || null,
        tokensIn: tokensIn ?? null,
        tokensOut: tokensOut ?? null,
        status,
        error: error || null,
      },
    });

    // Create linked tool calls if provided
    if (Array.isArray(toolCalls) && toolCalls.length > 0) {
      await prisma.toolCall.createMany({
        data: toolCalls.map(
          (tc: {
            serverName: string;
            toolName: string;
            arguments: string | object;
            result?: string | object;
            status?: string;
            durationMs?: number;
            error?: string;
          }) => ({
            conversationId,
            messageId: message.id,
            serverName: tc.serverName,
            toolName: tc.toolName,
            arguments:
              typeof tc.arguments === "string"
                ? tc.arguments
                : JSON.stringify(tc.arguments ?? {}),
            result:
              tc.result === undefined
                ? null
                : typeof tc.result === "string"
                  ? tc.result
                  : JSON.stringify(tc.result),
            status: tc.status || "success",
            durationMs: tc.durationMs ?? null,
            error: tc.error || null,
            finishedAt: new Date(),
          })
        ),
      });
    }

    // Update conversation aggregates
    const tokenIn = tokensIn ?? 0;
    const tokenOut = tokensOut ?? 0;

    await prisma.conversation.update({
      where: { id: conversationId },
      data: {
        lastMessageAt: new Date(),
        totalTokensIn: { increment: tokenIn },
        totalTokensOut: { increment: tokenOut },
        // Auto-title from first user message
        ...(role === "user"
          ? {
              title: {
                // only set if still default
                set: undefined as unknown as string, // handled below
              },
            }
          : {}),
      },
    });

    // Set title from first user message if still default
    if (role === "user") {
      const conv = await prisma.conversation.findUnique({
        where: { id: conversationId },
        select: { title: true, _count: { select: { messages: true } } },
      });
      if (
        conv &&
        (conv.title === "گفتگوی جدید" || !conv.title) &&
        conv._count.messages <= 2
      ) {
        const short =
          content.length > 60 ? content.slice(0, 57) + "…" : content;
        await prisma.conversation.update({
          where: { id: conversationId },
          data: { title: short },
        });
      }
    }

    // Return message with tool calls
    const full = await prisma.message.findUnique({
      where: { id: message.id },
      include: { toolCalls: true, attachments: true },
    });

    return NextResponse.json(full, { status: 201 });
  } catch (error) {
    console.error("[messages POST]", error);
    return NextResponse.json(
      { error: "Failed to save message" },
      { status: 500 }
    );
  }
}
