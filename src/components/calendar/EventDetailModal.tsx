"use client";

import { useEffect, useState, useCallback } from "react";
import {
  X,
  MapPin,
  Clock,
  Calendar,
  Trash2,
  Edit3,
  MessageSquare,
  Send,
  CheckCircle2,
  HelpCircle,
  XCircle,
} from "lucide-react";
import {
  CalendarEventItem,
  ChatMessageItem,
  GroupItem,
  RSVPStatus,
} from "@/types/calendar";
import { CategoryIcon, VisibilityBadgeIcon } from "@/components/CategoryIcon";
import { canModifyEvent } from "@/lib/permissions";

interface EventDetailModalProps {
  event: CalendarEventItem;
  currentUserId: string;
  groups: GroupItem[];
  onClose: () => void;
  onEdit: (event: CalendarEventItem) => void;
  onDeleted: () => void;
  onRsvpChanged: () => void;
}

export function EventDetailModal({
  event,
  currentUserId,
  groups,
  onClose,
  onEdit,
  onDeleted,
  onRsvpChanged,
}: EventDetailModalProps) {
  const [tab, setTab] = useState<"info" | "chat">("info");
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const group = groups.find((g) => g.id === event.groupId);
  const canModify = canModifyEvent({
    userId: currentUserId,
    eventCreatorId: event.creatorId,
    groupId: event.groupId,
    groupRole: group?.myRole,
  });

  const isGroupShared =
    Boolean(event.groupId) && event.visibility === "GROUP_SHARED";
  const myRsvp = event.rsvps.find((r) => r.userId === currentUserId)?.status;
  const canChat =
    isGroupShared &&
    (group?.myRole === "ADMIN" || group?.myRole === "MEMBER");

  const loadMessages = useCallback(async () => {
    if (!event.groupId || !isGroupShared) return;
    const res = await fetch(
      `/api/chat?groupId=${event.groupId}&eventId=${event.id}`
    );
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages || []);
    }
  }, [event.groupId, event.id, isGroupShared]);

  useEffect(() => {
    if (tab === "chat") {
      loadMessages();
      const timer = setInterval(loadMessages, 5000);
      return () => clearInterval(timer);
    }
  }, [tab, loadMessages]);

  async function handleRsvp(status: RSVPStatus) {
    const res = await fetch(`/api/events/${event.id}/rsvp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      onRsvpChanged();
    }
  }

  async function handleDelete() {
    if (!confirm("Hapus agenda ini?")) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/events/${event.id}`, { method: "DELETE" });
      if (res.ok) {
        onDeleted();
      }
    } finally {
      setDeleting(false);
    }
  }

  async function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim() || !event.groupId) return;
    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId: event.groupId,
          eventId: event.id,
          content: chatInput,
        }),
      });
      if (res.ok) {
        setChatInput("");
        await loadMessages();
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/20 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl shadow-rose-200 w-full max-w-lg border border-rose-100 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div
          className="px-5 py-4 border-b border-rose-100 flex items-start justify-between gap-3"
          style={event.group ? { background: `linear-gradient(135deg, ${event.group.color}18, ${event.group.color}08)` } : { background: "linear-gradient(135deg, #fff1f2, #fdf2f8)" }}
        >
          <div>
            <div className="flex items-center gap-2 mb-1">
              {event.group ? (
                <span
                  className="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white shadow-sm"
                  style={{ backgroundColor: event.group.color }}
                >
                  {event.group.name}
                </span>
              ) : (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-600">
                  Agenda Pribadi
                </span>
              )}
              <span className="text-slate-400 flex items-center gap-1 text-xs">
                <CategoryIcon category={event.category} className="w-3.5 h-3.5" />
                <VisibilityBadgeIcon visibility={event.visibility} />
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900">{event.title}</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-white/70 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        {isGroupShared && (
          <div className="px-5 border-b border-rose-100 flex gap-4">
            <button
              type="button"
              onClick={() => setTab("info")}
              className={`py-2.5 text-xs font-semibold border-b-2 transition ${
                tab === "info"
                  ? "border-rose-500 text-rose-500"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              Detail &amp; RSVP
            </button>
            <button
              type="button"
              onClick={() => setTab("chat")}
              className={`py-2.5 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition ${
                tab === "chat"
                  ? "border-sky-500 text-sky-500"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Diskusi Event ({messages.length || event._count?.messages || 0})</span>
            </button>
          </div>
        )}

        {/* Body */}
        {tab === "info" ? (
          <div className="p-5 space-y-4 overflow-y-auto">
            <div className="space-y-2 text-sm text-slate-700">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>{event.date}</span>
              </div>
              {(event.startTime || event.endTime) && (
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-slate-400" />
                  <span>
                    {event.startTime || "--:--"}
                    {event.endTime ? ` - ${event.endTime}` : ""}
                  </span>
                </div>
              )}
              {event.location && (
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  <span>{event.location}</span>
                </div>
              )}
            </div>

            {event.description && (
              <div className="bg-slate-50 rounded-xl p-3.5 text-sm text-slate-700 whitespace-pre-line">
                {event.description}
              </div>
            )}

            <div className="text-xs text-slate-400">
              Dibuat oleh <strong className="text-slate-600">{event.creator.name}</strong>
            </div>

            {isGroupShared && (
              <div className="border-t border-slate-100 pt-4 space-y-3">
                <div className="text-xs font-semibold text-slate-700">
                  Konfirmasi Kehadiran (RSVP)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRsvp("GOING")}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                      myRsvp === "GOING"
                        ? "bg-emerald-500 border-emerald-500 text-white shadow-sm shadow-emerald-200"
                        : "border-slate-200 text-slate-600 hover:border-emerald-300 hover:bg-emerald-50"
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Hadir
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRsvp("MAYBE")}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                      myRsvp === "MAYBE"
                        ? "bg-amber-400 border-amber-400 text-white shadow-sm shadow-amber-200"
                        : "border-slate-200 text-slate-600 hover:border-amber-300 hover:bg-amber-50"
                    }`}
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    Mungkin
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRsvp("NOT_GOING")}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                      myRsvp === "NOT_GOING"
                        ? "bg-rose-500 border-rose-500 text-white shadow-sm shadow-rose-200"
                        : "border-slate-200 text-slate-600 hover:border-rose-300 hover:bg-rose-50"
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Tidak
                  </button>
                </div>

                {event.rsvps.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {event.rsvps.map((r) => (
                      <span
                        key={r.id}
                        className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700"
                      >
                        {r.user.name}:{" "}
                        <strong>
                          {r.status === "GOING"
                            ? "Hadir"
                            : r.status === "MAYBE"
                            ? "Mungkin"
                            : "Tidak"}
                        </strong>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {canModify && (
              <div className="border-t border-rose-50 pt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(event)}
                  className="px-3 py-1.5 text-xs font-semibold text-rose-600 border border-rose-200 hover:bg-rose-50 rounded-xl flex items-center gap-1.5 transition"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="px-3 py-1.5 text-xs font-semibold text-rose-600 border border-rose-200 hover:bg-rose-50 rounded-xl flex items-center gap-1.5 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {deleting ? "Menghapus..." : "Hapus"}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col flex-1 min-h-[320px]">
            <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-slate-50/50">
              {messages.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-10">
                  Belum ada diskusi untuk agenda ini. Mulai obrolan!
                </p>
              ) : (
                messages.map((m) => {
                  const isMe = m.userId === currentUserId;
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${
                        isMe ? "items-end" : "items-start"
                      }`}
                    >
                      <span className="text-[10px] text-slate-400 mb-0.5 px-1">
                        {m.user.name}
                      </span>
                      <div
                        className={`px-3 py-2 rounded-xl text-xs max-w-[80%] ${
                          isMe
                            ? "bg-gradient-to-r from-sky-500 to-sky-600 text-white shadow-sm shadow-sky-200"
                            : "bg-white border border-rose-100 text-slate-800"
                        }`}
                      >
                        {m.content}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {canChat ? (
              <form
                onSubmit={handleSendChat}
                className="p-3 border-t border-slate-200 bg-white flex gap-2"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Tulis pesan untuk agenda ini..."
                  className="flex-1 px-3 py-2 text-xs rounded-xl border border-rose-200 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
                <button
                  type="submit"
                  disabled={sending}
                  className="px-3 py-2 bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <div className="p-3 border-t border-slate-200 bg-slate-50 text-[11px] text-slate-500 text-center">
                Role Viewer hanya dapat membaca diskusi.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
