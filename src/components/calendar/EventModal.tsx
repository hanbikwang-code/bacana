"use client";

import { useState } from "react";
import { X } from "lucide-react";
import {
  CalendarEventItem,
  EventCategory,
  EventVisibility,
  GroupItem,
} from "@/types/calendar";
import { EVENT_CATEGORIES, EVENT_VISIBILITIES } from "@/lib/constants";
import { CategoryIcon } from "@/components/CategoryIcon";

interface EventModalProps {
  initialDate: string;
  groups: GroupItem[];
  editingEvent?: CalendarEventItem | null;
  onClose: () => void;
  onSaved: () => void;
}

export function EventModal({
  initialDate,
  groups,
  editingEvent,
  onClose,
  onSaved,
}: EventModalProps) {
  const writableGroups = groups.filter(
    (g) => g.myRole === "ADMIN" || g.myRole === "MEMBER"
  );

  const [title, setTitle] = useState(editingEvent?.title || "");
  const [date, setDate] = useState(editingEvent?.date || initialDate);
  const [startTime, setStartTime] = useState(editingEvent?.startTime || "");
  const [endTime, setEndTime] = useState(editingEvent?.endTime || "");
  const [location, setLocation] = useState(editingEvent?.location || "");
  const [description, setDescription] = useState(
    editingEvent?.description || ""
  );
  const [groupId, setGroupId] = useState<string>(editingEvent?.groupId || "");
  const [visibility, setVisibility] = useState<EventVisibility>(
    editingEvent?.visibility || "PRIVATE"
  );
  const [category, setCategory] = useState<EventCategory>(
    editingEvent?.category || "GENERAL"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleScopeChange(newGroupId: string) {
    setGroupId(newGroupId);
    if (!newGroupId) {
      setVisibility("PRIVATE");
    } else if (visibility === "PRIVATE") {
      setVisibility("GROUP_SHARED");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const url = editingEvent
        ? `/api/events/${editingEvent.id}`
        : "/api/events";
      const method = editingEvent ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          date,
          startTime: startTime || null,
          endTime: endTime || null,
          location,
          description,
          groupId: groupId || null,
          visibility: groupId ? visibility : "PRIVATE",
          category,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan agenda.");
        return;
      }
      onSaved();
    } catch {
      setError("Terjadi kesalahan koneksi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/20 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl shadow-rose-200 w-full max-w-lg border border-rose-100 overflow-hidden">
        <div className="px-5 py-4 bg-gradient-to-r from-rose-50 to-pink-50 border-b border-rose-100 flex items-center justify-between">
          <h3 className="font-bold text-rose-900">
            {editingEvent ? "Edit Agenda" : "Tambah Agenda Baru"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-rose-400 hover:text-rose-600 hover:bg-rose-50 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Judul Agenda
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Misal: Rapat Panitia atau Liburan ke Bandung"
              className="w-full px-3 py-2 rounded-xl border border-rose-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tanggal
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-rose-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mulai
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-rose-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Selesai
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-rose-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
              />
            </div>
          </div>

          {!editingEvent && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kalender Tujuan
              </label>
              <select
                value={groupId}
                onChange={(e) => handleScopeChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-rose-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-rose-400"
              >
                <option value="">Kalender Pribadi (Hanya Saya)</option>
                {writableGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    Grup: {g.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {groupId && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Privasi di Grup
              </label>
              <div className="grid grid-cols-2 gap-2">
                {EVENT_VISIBILITIES.filter((v) => v.value !== "PRIVATE").map(
                  (v) => (
                    <button
                      key={v.value}
                      type="button"
                      onClick={() => setVisibility(v.value)}
                      className={`p-2.5 rounded-xl border text-left transition ${
                        visibility === v.value
                          ? "border-rose-400 bg-rose-50"
                          : "border-slate-200 hover:border-rose-200 hover:bg-rose-50/50"
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900">
                        {v.label}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {v.description}
                      </div>
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kategori &amp; Ikon Agenda
            </label>
            <div className="grid grid-cols-2 gap-2">
              {EVENT_CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition ${
                    category === cat.value
                      ? "border-rose-400 bg-rose-50 text-rose-900"
                      : "border-slate-200 text-slate-700 hover:border-rose-200 hover:bg-rose-50/50"
                  }`}
                >
                  <CategoryIcon category={cat.value} className="w-4 h-4" />
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Lokasi (Opsional)
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Misal: Cafe Kopi / Gedung Serbaguna"
              className="w-full px-3 py-2 rounded-xl border border-rose-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Catatan / Deskripsi (Opsional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detail tambahan, dresscode, atau perlengkapan..."
              className="w-full px-3 py-2 rounded-xl border border-rose-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400"
            />
          </div>

          {error && (
            <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-rose-50 rounded-xl transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 disabled:opacity-60 rounded-xl shadow-md shadow-rose-200 transition"
            >
              {loading ? "Menyimpan..." : "Simpan Agenda"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
