"use client";

import { useState } from "react";
import { Vote, Plus, CheckCircle2, CalendarPlus, Trash2, XCircle } from "lucide-react";
import { EventCategory, GroupItem, SchedulePollItem } from "@/types/calendar";
import { EVENT_CATEGORIES } from "@/lib/constants";
import { CategoryIcon } from "@/components/CategoryIcon";

interface PollPanelProps {
  polls: SchedulePollItem[];
  groups: GroupItem[];
  currentUserId: string;
  onRefresh: () => void;
  onConverted: () => void;
}

export function PollPanel({
  polls,
  groups,
  currentUserId,
  onRefresh,
  onConverted,
}: PollPanelProps) {
  const writableGroups = groups.filter(
    (g) => g.myRole === "ADMIN" || g.myRole === "MEMBER"
  );

  const [showCreate, setShowCreate] = useState(false);
  const [groupId, setGroupId] = useState(writableGroups[0]?.id || "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<EventCategory>("GENERAL");
  const [options, setOptions] = useState<Array<{ date: string; startTime: string }>>([
    { date: "", startTime: "19:00" },
    { date: "", startTime: "19:00" },
  ]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [closingPollId, setClosingPollId] = useState<string | null>(null);

  async function handleCreatePoll(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const validOptions = options.filter((o) => o.date);
    if (validOptions.length < 2) {
      setError("Masukkan minimal 2 opsi tanggal.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/polls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId: groupId || writableGroups[0]?.id,
          title,
          description,
          category,
          options: validOptions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat polling.");
        return;
      }
      setTitle("");
      setDescription("");
      setShowCreate(false);
      onRefresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleVote(pollId: string, optionId: string) {
    const res = await fetch(`/api/polls/${pollId}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ optionId }),
    });
    if (res.ok) {
      onRefresh();
    }
  }

  async function handleConvert(pollId: string, optionId: string) {
    if (!confirm("Tetapkan tanggal ini menjadi agenda resmi di kalender grup?")) {
      return;
    }
    const res = await fetch(`/api/polls/${pollId}/convert`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ optionId }),
    });
    if (res.ok) {
      onConverted();
    }
  }

  async function handleClosePoll(pollId: string) {
    if (!confirm("Tutup polling ini tanpa mengonversi ke agenda?")) {
      return;
    }
    setClosingPollId(pollId);
    try {
      const res = await fetch(`/api/polls/${pollId}/close`, {
        method: "POST",
      });
      if (res.ok) {
        onRefresh();
      }
    } finally {
      setClosingPollId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white/70 backdrop-blur-sm rounded-2xl border border-rose-100 p-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-sm">
              <Vote className="w-4 h-4 text-white" />
            </div>
            <span>Polling Jadwal Grup</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Diskusikan beberapa opsi tanggal bersama anggota sebelum menguncinya
            menjadi agenda kalender.
          </p>
        </div>

        {writableGroups.length > 0 && (
          <button
            type="button"
            onClick={() => setShowCreate(!showCreate)}
            className="px-3.5 py-2 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-md shadow-rose-200 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Polling Tanggal</span>
          </button>
        )}
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreatePoll}
          className="bg-white/80 backdrop-blur-sm rounded-2xl border border-rose-200 p-5 space-y-4 shadow-sm"
        >
          <h3 className="font-bold text-sm text-slate-900">
            Usulkan Kandidat Tanggal Baru
          </h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pilih Grup
              </label>
              <select
                value={groupId || writableGroups[0]?.id || ""}
                onChange={(e) => setGroupId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
              >
                {writableGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Judul Rencana Acara
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Misal: Bukber / Liburan Akhir Pekan"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Opsi Tanggal &amp; Jam
            </label>
            {options.map((opt, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <input
                  type="date"
                  required
                  value={opt.date}
                  onChange={(e) => {
                    const copy = [...options];
                    copy[idx].date = e.target.value;
                    setOptions(copy);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm"
                />
                <input
                  type="time"
                  value={opt.startTime}
                  onChange={(e) => {
                    const copy = [...options];
                    copy[idx].startTime = e.target.value;
                    setOptions(copy);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      setOptions(options.filter((_, i) => i !== idx))
                    }
                    className="p-1.5 text-rose-500 hover:bg-rose-50 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setOptions([...options, { date: "", startTime: "19:00" }])
              }
              className="text-xs font-semibold text-rose-600 hover:underline"
            >
              + Tambah Opsi Tanggal
            </button>
          </div>

          {error && (
            <div className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-rose-50 rounded-xl transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white rounded-xl shadow-md shadow-rose-200 transition"
            >
              {loading ? "Menyimpan..." : "Publikasikan Polling"}
            </button>
          </div>
        </form>
      )}

      {polls.length === 0 ? (
        <div className="bg-white/70 backdrop-blur-sm rounded-2xl border border-rose-100 p-10 text-center text-sm text-slate-500">
          Belum ada polling jadwal aktif di grup Anda.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {polls.map((poll) => {
            const group = groups.find((g) => g.id === poll.groupId);
            const canConvert =
              poll.status === "OPEN" &&
              (group?.myRole === "ADMIN" || poll.creatorId === currentUserId);
            const canClose =
              poll.status === "OPEN" &&
              (group?.myRole === "ADMIN" || poll.creatorId === currentUserId);
            const canVote =
              poll.status === "OPEN" &&
              (group?.myRole === "ADMIN" || group?.myRole === "MEMBER");

            return (
              <div
                key={poll.id}
                className="bg-white/80 backdrop-blur-sm rounded-2xl border border-rose-100 p-5 space-y-3 shadow-sm overflow-hidden relative"
              >
                <div
                  className="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
                  style={{ backgroundColor: poll.group.color }}
                />
                <div className="flex items-start justify-between gap-2 pt-1">
                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span
                        className="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white shadow-sm"
                        style={{ backgroundColor: poll.group.color }}
                      >
                        {poll.group.name}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          poll.status === "OPEN"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {poll.status === "OPEN"
                          ? "🗳 Sedang Voting"
                          : "✅ Sudah Jadi Agenda"}
                      </span>
                      {canClose && (
                        <button
                          type="button"
                          onClick={() => handleClosePoll(poll.id)}
                          disabled={closingPollId === poll.id}
                          className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-700 transition disabled:opacity-50 flex items-center gap-1"
                          title="Tutup polling tanpa konversi"
                        >
                          <XCircle className="w-3 h-3" />
                          Tutup
                        </button>
                      )}
                    </div>
                    <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
                      <CategoryIcon category={poll.category} />
                      <span>{poll.title}</span>
                    </h3>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  {poll.options.map((opt) => {
                    const votedByMe = opt.votes.some(
                      (v) => v.userId === currentUserId
                    );
                    return (
                      <div
                        key={opt.id}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition ${
                          votedByMe
                            ? "border-rose-300 bg-rose-50"
                            : "border-slate-200 hover:border-rose-200"
                        }`}
                      >
                        <div>
                          <div className="text-xs font-semibold text-slate-900">
                            {opt.date} {opt.startTime ? `• ${opt.startTime}` : ""}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {opt.votes.length} suara
                            {opt.votes.length > 0
                              ? ` (${opt.votes.map((v) => v.user.name.split(" ")[0]).join(", ")})`
                              : ""}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {canVote && (
                            <button
                              type="button"
                              onClick={() => handleVote(poll.id, opt.id)}
                              className={`px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1 transition ${
                                votedByMe
                                  ? "bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-sm shadow-rose-200"
                                  : "bg-slate-100 text-slate-700 hover:bg-rose-100 hover:text-rose-600"
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {votedByMe ? "Dipilih" : "Pilih"}
                            </button>
                          )}
                          {canConvert && (
                            <button
                              type="button"
                              onClick={() => handleConvert(poll.id, opt.id)}
                              title="Kunci tanggal ini menjadi Agenda Kalender"
                              className="px-2.5 py-1 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-white flex items-center gap-1 shadow-sm shadow-emerald-200 transition"
                            >
                              <CalendarPlus className="w-3.5 h-3.5" />
                              Kunci
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
