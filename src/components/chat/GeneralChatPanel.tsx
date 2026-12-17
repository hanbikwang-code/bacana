"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { MessageSquare, Send } from "lucide-react";
import { ChatMessageItem, GroupItem } from "@/types/calendar";
import { useServerEvents } from "@/hooks/useServerEvents";

interface GeneralChatPanelProps {
  groups: GroupItem[];
  currentUserId: string;
}

export function GeneralChatPanel({
  groups,
  currentUserId,
}: GeneralChatPanelProps) {
  const [selectedGroupId, setSelectedGroupId] = useState(groups[0]?.id || "");
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const activeGroupId = selectedGroupId || groups[0]?.id || "";
  const activeGroup = groups.find((g) => g.id === activeGroupId);
  const canSend =
    activeGroup?.myRole === "ADMIN" || activeGroup?.myRole === "MEMBER";

  // Keep activeGroupId in a ref so SSE callback can access current value
  const activeGroupIdRef = useRef(activeGroupId);
  activeGroupIdRef.current = activeGroupId;

  const loadMessages = useCallback(async () => {
    if (!activeGroupId) return;
    const res = await fetch(`/api/chat?groupId=${activeGroupId}`);
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages || []);
    }
  }, [activeGroupId]);

  // Initial load and reload when switching groups
  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  // SSE: append new messages pushed from server without full refetch
  useServerEvents({
    enabled: !!activeGroupId,
    onChat: (groupId, newMessages) => {
      if (groupId !== activeGroupIdRef.current) return;
      setMessages((prev) => {
        const existingIds = new Set(prev.map((m) => m.id));
        const fresh = newMessages.filter((m) => !existingIds.has(m.id));
        return fresh.length > 0 ? [...prev, ...fresh] : prev;
      });
    },
  });

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !activeGroupId) return;
    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId: activeGroupId,
          eventId: null,
          content: input,
        }),
      });
      if (res.ok) {
        setInput("");
        await loadMessages();
      }
    } finally {
      setSending(false);
    }
  }

  if (groups.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
        Gabung atau buat grup terlebih dahulu untuk menggunakan General Group Chat.
      </div>
    );
  }

  return (
    <div className="bg-white/70 backdrop-blur-sm rounded-2xl border border-rose-100 overflow-hidden grid md:grid-cols-4 min-h-[540px] shadow-sm">
      {/* List Grup */}
      <div className="border-r border-rose-100 p-3 space-y-1 bg-rose-50/40">
        <div className="text-xs font-bold text-sky-500 px-2 py-1.5 uppercase tracking-wider">
          General Chat Grup
        </div>
        {groups.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setSelectedGroupId(g.id)}
            style={activeGroupId === g.id ? { backgroundColor: g.color } : undefined}
            className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
              activeGroupId === g.id
                ? "text-white shadow-sm"
                : "text-slate-700 hover:bg-rose-100"
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{
                backgroundColor: activeGroupId === g.id ? "rgba(255,255,255,0.7)" : g.color,
              }}
            />
            <span className="truncate">{g.name}</span>
          </button>
        ))}
      </div>

      {/* Room Chat */}
      <div className="md:col-span-3 flex flex-col">
        <div
          className="px-5 py-3.5 border-b border-rose-100 flex items-center justify-between"
          style={activeGroup ? { background: `linear-gradient(90deg, ${activeGroup.color}12, transparent)` } : undefined}
        >
          <div className="flex items-center gap-2">
            <span
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: activeGroup?.color || "#7c3aed" }}
            >
              <MessageSquare className="w-3.5 h-3.5 text-white" />
            </span>
            <span className="font-bold text-sm text-slate-900">
              {activeGroup?.name} — General Chat
            </span>
          </div>
          <span className="text-[11px] text-slate-400">
            Untuk diskusi umum grup
          </span>
        </div>

        <div className="flex-1 p-5 space-y-3 overflow-y-auto bg-sky-50/20 max-h-[420px]">
          {messages.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-16">
              Belum ada pesan di General Chat grup ini.
            </p>
          ) : (
            messages.map((m) => {
              const isMe = m.userId === currentUserId;
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                >
                  <span className="text-[10px] text-slate-400 mb-0.5 px-1">
                    {m.user.name}
                  </span>
                  <div
                    className={`px-3.5 py-2 rounded-2xl text-xs max-w-[75%] ${
                      isMe
                        ? "text-white shadow-sm"
                        : "bg-white border border-rose-100 text-slate-800"
                    }`}
                    style={isMe ? { backgroundColor: activeGroup?.color || "#7c3aed" } : undefined}
                  >
                    {m.content}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {canSend ? (
          <form
            onSubmit={handleSend}
            className="p-3.5 border-t border-rose-100 bg-white flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Kirim pesan ke ${activeGroup?.name}...`}
              className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-rose-200 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
            <button
              type="submit"
              disabled={sending}
              style={{ backgroundColor: activeGroup?.color || "#7c3aed" }}
              className="px-4 py-2 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 transition"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kirim</span>
            </button>
          </form>
        ) : (
          <div className="p-3.5 border-t border-rose-100 bg-rose-50/50 text-xs text-slate-500 text-center">
            Role Viewer hanya dapat membaca pesan.
          </div>
        )}
      </div>
    </div>
  );
}
