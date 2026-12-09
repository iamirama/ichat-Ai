/**
 * Context Compaction
 * When conversation grows large, summarize older messages so the
 * active context window stays manageable while full history remains in DB.
 */

import { prisma } from "./prisma";

const DEFAULT_TOKEN_THRESHOLD = 80_000; // trigger compaction around this many tokens
const KEEP_RECENT_MESSAGES = 12; // always keep the last N messages raw

export async function maybeCompactConversation(
  conversationId: string,
  options?: { tokenThreshold?: number; keepRecent?: number }
) {
  const threshold = options?.tokenThreshold ?? DEFAULT_TOKEN_THRESHOLD;
  const keepRecent = options?.keepRecent ?? KEEP_RECENT_MESSAGES;

  const conv = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: {
      id: true,
      totalTokensIn: true,
      totalTokensOut: true,
      summary: true,
    },
  });

  if (!conv) return null;

  const totalTokens = conv.totalTokensIn + conv.totalTokensOut;
  if (totalTokens < threshold) return null;

  // Load messages ordered
  const messages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      role: true,
      content: true,
      createdAt: true,
    },
  });

  if (messages.length <= keepRecent + 4) return null;

  const toSummarize = messages.slice(0, -keepRecent);
  const recent = messages.slice(-keepRecent);

  // Build a lightweight textual summary of older turns
  // (In production you would call an LLM here for a real summary)
  const lines = toSummarize.map((m) => {
    const preview =
      m.content.length > 180 ? m.content.slice(0, 177) + "…" : m.content;
    return `[${m.role}] ${preview}`;
  });

  const newSummaryParts: string[] = [];
  if (conv.summary) {
    newSummaryParts.push(conv.summary);
  }
  newSummaryParts.push(
    `--- compacted ${toSummarize.length} messages ---\n` + lines.join("\n")
  );

  const summary = newSummaryParts.join("\n\n").slice(0, 12_000); // hard cap

  await prisma.conversation.update({
    where: { id: conversationId },
    data: {
      summary,
      compactedAt: new Date(),
    },
  });

  return {
    compactedCount: toSummarize.length,
    keptRecent: recent.length,
    summaryLength: summary.length,
  };
}

/**
 * Build the context payload that should be sent to the model.
 * Uses summary (if any) + recent messages, and excludes bulky tool results
 * unless explicitly requested.
 */
export async function buildModelContext(
  conversationId: string,
  options?: { includeToolResults?: boolean; maxMessages?: number }
) {
  const maxMessages = options?.maxMessages ?? 24;
  const includeToolResults = options?.includeToolResults ?? false;

  const conv = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: {
      systemPrompt: true,
      summary: true,
      modelId: true,
    },
  });

  if (!conv) return null;

  const messages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "desc" },
    take: maxMessages,
    include: includeToolResults
      ? { toolCalls: true }
      : { toolCalls: false },
  });

  // chronological
  messages.reverse();

  const contextMessages: Array<{
    role: string;
    content: string;
  }> = [];

  if (conv.systemPrompt) {
    contextMessages.push({ role: "system", content: conv.systemPrompt });
  }

  if (conv.summary) {
    contextMessages.push({
      role: "system",
      content:
        "Previous conversation summary (older messages compacted):\n" +
        conv.summary,
    });
  }

  for (const m of messages) {
    contextMessages.push({
      role: m.role,
      content: m.content,
    });
  }

  return {
    modelId: conv.modelId,
    messages: contextMessages,
  };
}
