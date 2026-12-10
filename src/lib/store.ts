"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type McpToolInfo = {
  name: string;
  description?: string;
  inputSchema?: unknown;
};

export type McpServer = {
  id: string;
  name: string;
  transport: "http" | "sse" | "stdio";
  url?: string;
  command?: string;
  args?: string;
  headers?: string; // JSON string
  enabled: boolean;
  createdAt: string;
  // runtime (persisted lightly)
  connected?: boolean;
  lastError?: string;
  transportUsed?: "http" | "sse";
  tools?: McpToolInfo[];
  resources?: Array<{ uri: string; name?: string; description?: string }>;
  prompts?: Array<{ name: string; description?: string }>;
};

export type WorkspaceFile = {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl?: string; // for small files / preview
  createdAt: string;
};

export type LocalConversation = {
  id: string;
  title: string;
  modelId: string | null;
  modelName: string | null;
  messages: Array<{
    id: string;
    role: "user" | "assistant" | "system";
    content: string;
    createdAt: string;
  }>;
  totalTokensIn: number;
  totalTokensOut: number;
  lastMessageAt: string;
  createdAt: string;
};

type AppState = {
  // Model
  selectedModelId: string | null;
  selectedModelName: string | null;
  setSelectedModel: (id: string, name?: string) => void;

  // MCP servers
  mcpServers: McpServer[];
  addMcpServer: (server: Omit<McpServer, "id" | "createdAt">) => void;
  updateMcpServer: (id: string, data: Partial<McpServer>) => void;
  removeMcpServer: (id: string) => void;
  toggleMcpServer: (id: string) => void;
  setServerDiscovery: (
    id: string,
    data: {
      connected: boolean;
      lastError?: string;
      transportUsed?: "http" | "sse";
      tools?: McpToolInfo[];
      resources?: McpServer["resources"];
      prompts?: McpServer["prompts"];
    }
  ) => void;

  // Files
  files: WorkspaceFile[];
  addFile: (file: Omit<WorkspaceFile, "id" | "createdAt">) => void;
  removeFile: (id: string) => void;

  // Local conversations (always works, even if API/DB fails)
  conversations: LocalConversation[];
  activeConversationId: string | null;
  setActiveConversationId: (id: string | null) => void;
  createConversation: (modelId?: string | null, modelName?: string | null) => string;
  deleteConversation: (id: string) => void;
  addMessage: (
    conversationId: string,
    message: { role: "user" | "assistant" | "system"; content: string }
  ) => void;
  updateConversationTitle: (id: string, title: string) => void;
  setConversationModel: (id: string, modelId: string, modelName?: string) => void;
};

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      selectedModelId: null,
      selectedModelName: null,
      setSelectedModel: (id, name) =>
        set({ selectedModelId: id, selectedModelName: name || id }),

      mcpServers: [],
      addMcpServer: (server) =>
        set((s) => ({
          mcpServers: [
            ...s.mcpServers,
            { ...server, id: uid(), createdAt: new Date().toISOString() },
          ],
        })),
      updateMcpServer: (id, data) =>
        set((s) => ({
          mcpServers: s.mcpServers.map((m) =>
            m.id === id ? { ...m, ...data } : m
          ),
        })),
      removeMcpServer: (id) =>
        set((s) => ({
          mcpServers: s.mcpServers.filter((m) => m.id !== id),
        })),
      toggleMcpServer: (id) =>
        set((s) => ({
          mcpServers: s.mcpServers.map((m) =>
            m.id === id ? { ...m, enabled: !m.enabled } : m
          ),
        })),
      setServerDiscovery: (id, data) =>
        set((s) => ({
          mcpServers: s.mcpServers.map((m) =>
            m.id === id
              ? {
                  ...m,
                  connected: data.connected,
                  lastError: data.lastError,
                  transportUsed: data.transportUsed,
                  tools: data.tools,
                  resources: data.resources,
                  prompts: data.prompts,
                }
              : m
          ),
        })),

      files: [],
      addFile: (file) =>
        set((s) => ({
          files: [
            {
              ...file,
              id: uid(),
              createdAt: new Date().toISOString(),
            },
            ...s.files,
          ],
        })),
      removeFile: (id) =>
        set((s) => ({ files: s.files.filter((f) => f.id !== id) })),

      conversations: [],
      activeConversationId: null,
      setActiveConversationId: (id) => set({ activeConversationId: id }),

      createConversation: (modelId, modelName) => {
        const id = uid();
        const now = new Date().toISOString();
        const state = get();
        const conv: LocalConversation = {
          id,
          title: "گفتگوی جدید",
          modelId: modelId ?? state.selectedModelId,
          modelName: modelName ?? state.selectedModelName,
          messages: [],
          totalTokensIn: 0,
          totalTokensOut: 0,
          lastMessageAt: now,
          createdAt: now,
        };
        set((s) => ({
          conversations: [conv, ...s.conversations],
          activeConversationId: id,
        }));
        return id;
      },

      deleteConversation: (id) =>
        set((s) => ({
          conversations: s.conversations.filter((c) => c.id !== id),
          activeConversationId:
            s.activeConversationId === id ? null : s.activeConversationId,
        })),

      addMessage: (conversationId, message) => {
        const msg = {
          id: uid(),
          role: message.role,
          content: message.content,
          createdAt: new Date().toISOString(),
        };
        set((s) => ({
          conversations: s.conversations.map((c) => {
            if (c.id !== conversationId) return c;
            const messages = [...c.messages, msg];
            let title = c.title;
            if (
              message.role === "user" &&
              (c.title === "گفتگوی جدید" || !c.title) &&
              c.messages.length === 0
            ) {
              title =
                message.content.length > 50
                  ? message.content.slice(0, 47) + "…"
                  : message.content;
            }
            return {
              ...c,
              title,
              messages,
              lastMessageAt: msg.createdAt,
            };
          }),
        }));
      },

      updateConversationTitle: (id, title) =>
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === id ? { ...c, title } : c
          ),
        })),

      setConversationModel: (id, modelId, modelName) =>
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === id
              ? { ...c, modelId, modelName: modelName || modelId }
              : c
          ),
        })),
    }),
    {
      name: "mcp-ai-workspace-v1",
      partialize: (s) => ({
        selectedModelId: s.selectedModelId,
        selectedModelName: s.selectedModelName,
        mcpServers: s.mcpServers,
        files: s.files.map((f) => ({
          ...f,
          // don't persist huge dataUrls in case of quota
          dataUrl: f.size > 500_000 ? undefined : f.dataUrl,
        })),
        conversations: s.conversations.slice(0, 50), // keep last 50
        activeConversationId: s.activeConversationId,
      }),
    }
  )
);
