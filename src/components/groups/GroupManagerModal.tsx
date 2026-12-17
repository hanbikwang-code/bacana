"use client";

import { useState } from "react";
import { X, Copy, Check, Shield, Users, Trash2 } from "lucide-react";
import { GroupItem, GroupRole } from "@/types/calendar";
import { GROUP_COLORS } from "@/lib/constants";

interface GroupManagerModalProps {
  groups: GroupItem[];
  currentUserId: string;
  onClose: () => void;
  onUpdated: () => void;
}

export function GroupManagerModal({
  groups,
  currentUserId,
  onClose,
  onUpdated,
}: GroupManagerModalProps) {
  const [tab, setTab] = useState<"list" | "create" | "join">("list");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(GROUP_COLORS[0]);
  const [inviteCode, setInviteCode] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [deletingMemberId, setDeletingMemberId] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, color }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat grup.");
        return;
      }
      setName("");
      setDescription("");
      setTab("list");
      onUpdated();
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/groups/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal bergabung ke grup.");
        return;
      }
      setInviteCode("");
      setTab("list");
      onUpdated();
    } finally {
      setLoading(false);
    }
  }

  async function handleRoleChange(
    groupId: string,
    userId: string,
    role: GroupRole
  ) {
    setError("");
    const res = await fetch(`/api/groups/${groupId}/members`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, role }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal mengubah role.");
      return;
    }
    onUpdated();
  }

  async function handleDeleteMember(groupId: string, userId: string, userName: string) {
    if (!window.confirm(`Hapus "${userName}" dari grup ini?`)) {
      return;
    }
    setError("");
    setDeletingMemberId(userId);
    try {
      const res = await fetch(`/api/groups/${groupId}/members?userId=${userId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menghapus anggota.");
        return;
      }
      onUpdated();
    } finally {
      setDeletingMemberId(null);
    }
  }

  function copyCode(code: string, id: string) {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Users className="w-5 h-5 text-indigo-600" />
            <span>Kelola Grup &amp; Anggota</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-3 border-b border-slate-100 flex gap-2">
          <button
            type="button"
            onClick={() => {
              setTab("list");
              setError("");
            }}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition ${
              tab === "list"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Grup Saya ({groups.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("create");
              setError("");
            }}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition ${
              tab === "create"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            + Buat Grup Baru
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("join");
              setError("");
            }}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition ${
              tab === "join"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            Gabung via Kode
          </button>
        </div>

        <div className="p-5 max-h-[70vh] overflow-y-auto">
          {error && (
            <div className="mb-4 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          {tab === "list" && (
            <div className="space-y-4">
              {groups.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  Anda belum tergabung di grup mana pun. Buat grup baru atau
                  masukkan kode undangan.
                </p>
              ) : (
                groups.map((g) => (
                  <div
                    key={g.id}
                    className="border border-slate-200 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: g.color }}
                        />
                        <div>
                          <h4 className="font-bold text-sm text-slate-900">
                            {g.name}
                          </h4>
                          {g.description && (
                            <p className="text-xs text-slate-500">
                              {g.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          Role Anda: {g.myRole}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyCode(g.inviteCode, g.id)}
                          className="text-xs px-2.5 py-1 rounded-md border border-slate-200 hover:bg-slate-50 flex items-center gap-1.5 font-mono text-slate-700"
                          title="Salin kode undangan"
                        >
                          {copiedId === g.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-slate-400" />
                          )}
                          {g.inviteCode}
                        </button>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-2.5">
                      <div className="text-[11px] font-semibold text-slate-500 mb-2 flex items-center gap-1">
                        <Shield className="w-3.5 h-3.5" />
                        <span>Anggota ({g.members.length})</span>
                      </div>
                      <div className="space-y-1.5">
                        {g.members.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between text-xs py-1 px-2 hover:bg-slate-50 rounded transition"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="w-5 h-5 rounded-full text-white text-[10px] font-bold flex items-center justify-center"
                                style={{ backgroundColor: m.user.avatarColor }}
                              >
                                {m.user.name.charAt(0).toUpperCase()}
                              </span>
                              <span className="font-medium text-slate-800">
                                {m.user.name}
                                {m.userId === currentUserId ? " (Anda)" : ""}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              {g.myRole === "ADMIN" ? (
                                <>
                                  <select
                                    value={m.role}
                                    onChange={(e) =>
                                      handleRoleChange(
                                        g.id,
                                        m.userId,
                                        e.target.value as GroupRole
                                      )
                                    }
                                    className="text-[11px] border border-slate-200 rounded px-2 py-0.5 bg-white"
                                  >
                                    <option value="ADMIN">ADMIN</option>
                                    <option value="MEMBER">MEMBER</option>
                                    <option value="VIEWER">VIEWER</option>
                                  </select>
                                  {m.userId !== currentUserId && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDeleteMember(g.id, m.userId, m.user.name)
                                      }
                                      disabled={deletingMemberId === m.userId}
                                      className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition disabled:opacity-50"
                                      title="Hapus anggota"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </>
                              ) : (
                                <span className="text-[11px] text-slate-500 font-medium">
                                  {m.role}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "create" && (
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Grup
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Misal: Panitia Acara / Keluarga Besar"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Deskripsi Singkat (Opsional)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tujuan atau catatan grup..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Warna Penanda di Kalender
                </label>
                <div className="flex gap-2">
                  {GROUP_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-7 h-7 rounded-full transition ${
                        color === c ? "ring-2 ring-offset-2 ring-slate-900" : ""
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg"
              >
                {loading ? "Membuat..." : "Buat Grup Sekarang"}
              </button>
            </form>
          )}

          {tab === "join" && (
            <form onSubmit={handleJoin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kode Undangan Grup
                </label>
                <input
                  type="text"
                  required
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="Misal: LIBUR1"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Minta kode 6 karakter dari Admin grup yang ingin Anda ikuti.
                </p>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg"
              >
                {loading ? "Memproses..." : "Gabung ke Grup"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
