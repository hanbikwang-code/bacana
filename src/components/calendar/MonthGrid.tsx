"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { CalendarEventItem } from "@/types/calendar";
import { CategoryIcon, VisibilityBadgeIcon } from "@/components/CategoryIcon";

const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

interface MonthGridProps {
  year: number;
  month: number; // 0-indexed (0 = Jan)
  events: CalendarEventItem[];
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  onSelectDateToAdd: (dateStr: string) => void;
  onSelectEvent: (event: CalendarEventItem) => void;
}

export function MonthGrid({
  year,
  month,
  events,
  onPrevMonth,
  onNextMonth,
  onToday,
  onSelectDateToAdd,
  onSelectEvent,
}: MonthGridProps) {
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const cells: Array<{ day: number | null; dateStr: string | null }> = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    cells.push({ day: null, dateStr: null });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(
      d
    ).padStart(2, "0")}`;
    cells.push({ day: d, dateStr });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ day: null, dateStr: null });
  }

  const eventsByDate: Record<string, CalendarEventItem[]> = {};
  for (const ev of events) {
    if (!eventsByDate[ev.date]) {
      eventsByDate[ev.date] = [];
    }
    eventsByDate[ev.date].push(ev);
  }

  return (
    <div className="bg-white/70 backdrop-blur-sm rounded-2xl border border-rose-100 shadow-sm overflow-hidden flex flex-col">
      {/* Header Navigasi Bulan */}
      <div className="px-5 py-4 border-b border-rose-100 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-rose-50 to-pink-50">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold bg-gradient-to-r from-rose-600 to-pink-500 bg-clip-text text-transparent">
            {MONTH_NAMES[month]} {year}
          </h2>
          <button
            type="button"
            onClick={onToday}
            className="px-2.5 py-1 text-xs font-semibold rounded-full border border-rose-300 text-rose-500 hover:bg-rose-50 transition"
          >
            Hari Ini
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Bulan Sebelumnya"
            className="p-2 rounded-xl border border-rose-200 text-rose-500 hover:bg-rose-50 transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Bulan Berikutnya"
            className="p-2 rounded-xl border border-rose-200 text-rose-500 hover:bg-rose-50 transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Nama Hari */}
      <div className="grid grid-cols-7 border-b border-rose-100 bg-rose-50/50">
        {DAY_NAMES.map((dayName, idx) => (
          <div
            key={dayName}
            className={`py-2.5 text-center text-xs font-bold uppercase tracking-wider ${
              idx === 0 ? "text-rose-400" : idx === 6 ? "text-sky-400" : "text-slate-400"
            }`}
          >
            {dayName}
          </div>
        ))}
      </div>

      {/* Grid Kotak Tanggal */}
      <div className="grid grid-cols-7 auto-rows-fr">
        {cells.map((cell, idx) => {
          if (!cell.day || !cell.dateStr) {
            return (
              <div
                key={`empty-${idx}`}
                className="min-h-[60px] lg:min-h-[115px] bg-slate-50/30 border-b border-r border-rose-50"
              />
            );
          }

          const dateStr = cell.dateStr;
          const isToday = dateStr === todayStr;
          const dayEvents = eventsByDate[dateStr] || [];
          const isSunday = idx % 7 === 0;
          const isSaturday = idx % 7 === 6;

          return (
            <div
              key={dateStr}
              className={`min-h-[60px] lg:min-h-[115px] p-1 lg:p-1.5 border-b border-r border-rose-50 flex flex-col group transition ${
                isToday ? "bg-rose-50/60" : "bg-white/60 hover:bg-rose-50/30"
              }`}
            >
              <div className="flex items-center justify-between mb-1 px-0.5">
                <span
                  className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full transition ${
                    isToday
                      ? "bg-gradient-to-br from-rose-400 to-pink-500 text-white shadow-sm shadow-rose-300"
                      : isSunday
                      ? "text-rose-400"
                      : isSaturday
                      ? "text-sky-400"
                      : "text-slate-600"
                  }`}
                >
                  {cell.day}
                </span>

                <button
                  type="button"
                  onClick={() => onSelectDateToAdd(dateStr)}
                  title={`Tambah agenda pada ${dateStr}`}
                  className="opacity-0 group-hover:opacity-100 p-0.5 rounded-full hover:bg-rose-200 text-rose-500 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-0.5 flex-1 overflow-y-auto max-h-[50px] lg:max-h-[110px]">
                {dayEvents.map((ev) => {
                  const isPrivate = !ev.groupId || ev.visibility === "PRIVATE";
                  const isBusyOnly = ev.visibility === "BUSY_ONLY";
                  const groupColor = ev.group?.color || "#7c3aed";

                  if (isBusyOnly) {
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => onSelectEvent(ev)}
                        className="w-full text-left px-1.5 py-0.5 lg:px-2 lg:py-1 rounded-full text-[10px] lg:text-[11px] leading-tight flex items-center gap-0.5 lg:gap-1 transition hover:opacity-80 bg-slate-200 text-slate-500"
                      >
                        <VisibilityBadgeIcon visibility={ev.visibility} />
                        <span className="truncate font-medium">Sibuk</span>
                      </button>
                    );
                  }

                  if (isPrivate) {
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => onSelectEvent(ev)}
                        className="w-full text-left px-1.5 py-0.5 lg:px-2 lg:py-1 rounded-full text-[10px] lg:text-[11px] leading-tight flex items-center gap-0.5 lg:gap-1 transition hover:opacity-80 bg-rose-100 text-rose-800 border border-dashed border-rose-300"
                      >
                        <CategoryIcon category={ev.category} className="w-3 h-3 shrink-0" />
                        <span className="truncate font-medium">
                          {ev.startTime ? `${ev.startTime} ` : ""}
                          {ev.title}
                        </span>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => onSelectEvent(ev)}
                      style={{ backgroundColor: groupColor }}
                      className="w-full text-left px-1.5 py-0.5 lg:px-2 lg:py-1 rounded-full text-[10px] lg:text-[11px] leading-tight flex items-center gap-0.5 lg:gap-1 transition hover:opacity-85 text-white shadow-sm"
                    >
                      <CategoryIcon category={ev.category} className="w-3 h-3 shrink-0 opacity-80" />
                      <span className="truncate font-semibold">
                        {ev.startTime ? `${ev.startTime} ` : ""}
                        {ev.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
