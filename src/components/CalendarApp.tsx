"use client";

import { useState, useEffect, useCallback } from "react";
import {
  CalendarDays,
  Plus,
  Users,
  Vote,
  MessageSquare,
  LogOut,
  Lock,
  EyeOff,
  X,
} from "lucide-react";
import {
  CalendarEventItem,
  GroupItem,
  SchedulePollItem,
  UserProfile,
} from "@/types/calendar";
import { EVENT_CATEGORIES } from "@/lib/constants";
import { CategoryIcon } from "@/components/CategoryIcon";
import { AuthScreen } from "@/components/AuthScreen";
import { MonthGrid } from "@/components/calendar/MonthGrid";
import { EventModal } from "@/components/calendar/EventModal";
import { EventDetailModal } from "@/components/calendar/EventDetailModal";
import { GroupManagerModal } from "@/components/groups/GroupManagerModal";
import { PollPanel } from "@/components/polls/PollPanel";
import { GeneralChatPanel } from "@/components/chat/GeneralChatPanel";
import { useServerEvents } from "@/hooks/useServerEvents";

export function CalendarApp({
  initialUser,
}: {
  initialUser: UserProfile | null;
}) {
  const [user, setUser] = useState<UserProfile | null>(initialUser);
  const [groups, setGroups] = useState<GroupItem[]>([]);
  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [polls, setPolls] = useState<SchedulePollItem[]>([]);

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth()); // 0-indexed

  const [activeTab, setActiveTab] = useState<"calendar" | "polls" | "chat">(
    "calendar"
  );
  const [showPrivate, setShowPrivate] = useState(true);
  const [visibleGroupIds, setVisibleGroupIds] = useState<Record<string, boolean>>(
    {}
  );

  // Modals
  const [eventModalDate, setEventModalDate] = useState<string | null>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEventItem | null>(
    null
  );
  const [selectedEvent, setSelectedEvent] = useState<CalendarEventItem | null>(
    null
  );
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;

  const fetchUserAndData = useCallback(async () => {
    const meRes = await fetch("/api/auth/me");
    if (!meRes.ok) {
      setUser(null);
      return;
    }
    const meData = await meRes.json();
    // Gunakan functional update + identity check agar tidak trigger re-render
    // kalau user ID sama (cegah infinite loop)
    setUser((prev) =>
      prev?.id === meData.user?.id ? prev : meData.user
    );

    const [groupsRes, eventsRes, pollsRes] = await Promise.all([
      fetch("/api/groups"),
      fetch(`/api/events?month=${monthKey}`),
      fetch("/api/polls"),
    ]);

    if (groupsRes.ok) {
      const gData = await groupsRes.json();
      const loadedGroups: GroupItem[] = gData.groups || [];
      setGroups(loadedGroups);
      setVisibleGroupIds((prev) => {
        const next = { ...prev };
        for (const g of loadedGroups) {
          if (next[g.id] === undefined) {
            next[g.id] = true;
          }
        }
        return next;
      });
    }

    if (eventsRes.ok) {
      const eData = await eventsRes.json();
      setEvents(eData.events || []);
    }

    if (pollsRes.ok) {
      const pData = await pollsRes.json();
      setPolls(pData.polls || []);
    }
  }, [monthKey]);

  const fetchPolls = useCallback(async () => {
    const res = await fetch('/api/polls');
    if (res.ok) {
      const data = await res.json();
      setPolls(data.polls || []);
    }
  }, []);

  const fetchEvents = useCallback(async () => {
    const res = await fetch(`/api/events?month=${monthKey}`);
    if (res.ok) {
      const data = await res.json();
      setEvents(data.events || []);
    }
  }, [monthKey]);

  useServerEvents({
    enabled: !!user,
    onPoll: () => fetchPolls(),
    onEvents: () => fetchEvents(),
  });

  useEffect(() => {
    if (user) {
      fetchUserAndData();
    }
    // Sengaja tidak include `user` di deps:
    // - Initial load: user dari initialUser/onSuccess sudah ada
    // - Month navigation: fetchUserAndData berubah saat monthKey berubah
    // - Login/register: onSuccess memanggil fetchUserAndData() langsung
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchUserAndData]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setGroups([]);
    setEvents([]);
    setPolls([]);
  }

  function handlePrevMonth() {
    if (month === 0) {
      setYear(year - 1);
      setMonth(11);
    } else {
      setMonth(month - 1);
    }
  }

  function handleNextMonth() {
    if (month === 11) {
      setYear(year + 1);
      setMonth(0);
    } else {
      setMonth(month + 1);
    }
  }

  function handleToday() {
    const d = new Date();
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  }

  if (!user) {
    return <AuthScreen onSuccess={fetchUserAndData} />;
  }

  const filteredEvents = events.filter((ev) => {
    if (!ev.groupId) {
      return showPrivate;
    }
    return visibleGroupIds[ev.groupId] !== false;
  });

  const openPollsCount = polls.filter((p) => p.status === "OPEN").length;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Topbar — single bar on mobile */}
      <header className="bg-white/80 backdrop-blur-md border-b border-rose-100 px-3 lg:px-6 py-2.5 lg:py-3 flex items-center justify-between gap-2 sticky top-0 z-30 shadow-sm">
        {/* Logo */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 lg:w-8 lg:h-8 rounded-xl bg-gradient-to-br from-rose-400 to-pink-500 flex items-center justify-center shadow-sm">
            <CalendarDays className="w-4 h-4 text-white" />
          </div>
          <span className="text-xl lg:text-lg font-black lg:font-bold tracking-tight bg-gradient-to-r from-rose-600 to-pink-500 bg-clip-text text-transparent">
            BACANA
          </span>
        </div>

        {/* Nav tabs — desktop only */}
        <nav className="hidden lg:flex items-center gap-1 bg-rose-50 p-1 rounded-xl border border-rose-100">
          <button
            type="button"
            onClick={() => setActiveTab("calendar")}
            title="Kalender"
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === "calendar"
                ? "bg-rose-500 text-white shadow-sm"
                : "text-rose-600 hover:bg-rose-100"
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span>Kalender</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("polls")}
            title="Polling Jadwal"
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition relative ${
              activeTab === "polls"
                ? "bg-rose-500 text-white shadow-sm"
                : "text-rose-600 hover:bg-rose-100"
            }`}
          >
            <Vote className="w-3.5 h-3.5" />
            <span>Polling</span>
            {openPollsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-white text-[10px] font-bold leading-none">
                {openPollsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("chat")}
            title="Chat Grup"
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              activeTab === "chat"
                ? "bg-sky-500 text-white shadow-sm"
                : "text-sky-600 hover:bg-sky-100"
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chat Grup</span>
          </button>
        </nav>

        {/* Desktop right: + button + avatar + name + logout */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              const todayStr = `${year}-${String(month + 1).padStart(2, "0")}-01`;
              setEditingEvent(null);
              setEventModalDate(todayStr);
            }}
            className="px-3.5 py-2 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white rounded-xl flex items-center gap-1.5 shadow-md shadow-rose-200 transition"
          >
            <Plus className="w-4 h-4" />
            <span className="text-xs font-semibold">Agenda Baru</span>
          </button>

          <div className="flex items-center gap-2 pl-2 border-l border-rose-100">
            <span
              className="w-8 h-8 rounded-xl text-white text-xs font-bold flex items-center justify-center shadow-sm shrink-0"
              style={{ backgroundColor: user.avatarColor }}
            >
              {user.name.charAt(0).toUpperCase()}
            </span>
            <span className="text-xs font-semibold text-slate-700">
              {user.name}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile right: avatar button only */}
        <button
          type="button"
          onClick={() => setShowMobileMenu(!showMobileMenu)}
          className="lg:hidden w-9 h-9 rounded-xl text-white text-sm font-bold flex items-center justify-center shadow-md shrink-0"
          style={{ backgroundColor: user.avatarColor }}
          title="Menu"
        >
          {user.name.charAt(0).toUpperCase()}
        </button>
      </header>

      {/* Mobile Menu — avatar-triggered nav + filter */}
      {showMobileMenu && (
        <div
          className="lg:hidden fixed inset-0 z-20"
          onClick={() => setShowMobileMenu(false)}
        >
          <div className="absolute inset-0 bg-black/20" />
          <div
            className="absolute top-[53px] right-3 w-64 bg-white rounded-2xl shadow-xl border border-rose-100 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* User info header */}
            <div className="px-4 py-3 bg-rose-50/50 border-b border-rose-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-8 h-8 rounded-xl text-white text-xs font-bold flex items-center justify-center shadow-sm shrink-0"
                  style={{ backgroundColor: user.avatarColor }}
                >
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span className="text-sm font-bold text-slate-800 truncate">{user.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowMobileMenu(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-rose-100 transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Nav items */}
            <button
              type="button"
              onClick={() => { setActiveTab("calendar"); setShowMobileMenu(false); }}
              className={`w-full px-4 py-3.5 flex items-center gap-3 text-sm font-semibold transition ${
                activeTab === "calendar" ? "bg-rose-50 text-rose-600" : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              <CalendarDays className="w-5 h-5 shrink-0" />
              <span>Kalender</span>
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab("polls"); setShowMobileMenu(false); }}
              className={`w-full px-4 py-3.5 flex items-center gap-3 text-sm font-semibold transition ${
                activeTab === "polls" ? "bg-rose-50 text-rose-600" : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Vote className="w-5 h-5 shrink-0" />
              <span>Polling</span>
              {openPollsCount > 0 && (
                <span className="ml-auto px-2 py-0.5 rounded-full bg-amber-400 text-white text-[10px] font-bold">
                  {openPollsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => { setActiveTab("chat"); setShowMobileMenu(false); }}
              className={`w-full px-4 py-3.5 flex items-center gap-3 text-sm font-semibold transition ${
                activeTab === "chat" ? "bg-sky-50 text-sky-600" : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              <MessageSquare className="w-5 h-5 shrink-0" />
              <span>Chat Grup</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const todayStr = `${year}-${String(month + 1).padStart(2, "0")}-01`;
                setEditingEvent(null);
                setEventModalDate(todayStr);
                setShowMobileMenu(false);
              }}
              className="w-full px-4 py-3.5 flex items-center gap-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              <Plus className="w-5 h-5 shrink-0" />
              <span>Tambah Agenda</span>
            </button>

            <div className="border-t border-slate-100" />

            {/* Filter section */}
            <div className="px-4 py-3 space-y-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Filter Kalender
              </span>
              <label className="flex items-center gap-2.5 cursor-pointer py-1">
                <input
                  type="checkbox"
                  checked={showPrivate}
                  onChange={(e) => setShowPrivate(e.target.checked)}
                  className="w-4 h-4 rounded accent-rose-500"
                />
                <span className="w-3 h-3 rounded border-2 border-dashed border-rose-300 shrink-0" />
                <span className="text-sm font-semibold text-slate-700">Agenda Pribadi</span>
              </label>
              {groups.map((g) => (
                <label key={g.id} className="flex items-center gap-2.5 cursor-pointer py-1">
                  <input
                    type="checkbox"
                    checked={visibleGroupIds[g.id] !== false}
                    onChange={(e) =>
                      setVisibleGroupIds({ ...visibleGroupIds, [g.id]: e.target.checked })
                    }
                    className="w-4 h-4 rounded accent-rose-500"
                  />
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: g.color }}
                  />
                  <span className="text-sm font-semibold text-slate-700 truncate">{g.name}</span>
                </label>
              ))}
              <button
                type="button"
                onClick={() => { setShowMobileMenu(false); setShowGroupModal(true); }}
                className="text-xs font-semibold text-rose-600 flex items-center gap-1 pt-0.5"
              >
                <Users className="w-3.5 h-3.5" />
                Kelola Grup
              </button>
            </div>

            <div className="border-t border-slate-100" />

            {/* Logout */}
            <button
              type="button"
              onClick={handleLogout}
              className="w-full px-4 py-3.5 flex items-center gap-3 text-sm font-semibold text-rose-500 hover:bg-rose-50 transition"
            >
              <LogOut className="w-5 h-5 shrink-0" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto p-3 lg:p-6 grid lg:grid-cols-12 gap-3 lg:gap-5">
        {/* Sidebar — desktop only */}
        <aside className="hidden lg:block lg:col-span-3 space-y-4">
          <div className="bg-white/70 backdrop-blur-sm rounded-2xl border border-rose-100 p-4 space-y-4 shadow-sm">
            <div>
              <div className="text-xs font-bold text-rose-500 uppercase tracking-wider mb-2.5">
                Filter Kalender
              </div>
              <label className="flex items-center justify-between p-2 rounded-xl hover:bg-rose-50 cursor-pointer transition">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={showPrivate}
                    onChange={(e) => setShowPrivate(e.target.checked)}
                    className="rounded accent-rose-500"
                  />
                  <span className="w-3 h-3 rounded border-2 border-dashed border-rose-300 bg-rose-50" />
                  <span className="text-xs font-semibold text-slate-800">
                    Agenda Pribadi
                  </span>
                </div>
                <Lock className="w-3.5 h-3.5 text-rose-400" />
              </label>
            </div>

            <div className="border-t border-rose-50 pt-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-rose-500 uppercase tracking-wider">
                  Grup Saya ({groups.length})
                </span>
                <button
                  type="button"
                  onClick={() => setShowGroupModal(true)}
                  className="text-xs font-semibold text-rose-600 hover:underline flex items-center gap-1"
                >
                  <Users className="w-3.5 h-3.5" />
                  Kelola
                </button>
              </div>

              {groups.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">
                  Belum ada grup. Klik &quot;Kelola&quot; untuk buat atau gabung
                  grup.
                </p>
              ) : (
                <div className="space-y-1">
                  {groups.map((g) => (
                    <label
                      key={g.id}
                      className="flex items-center justify-between p-2 rounded-xl hover:bg-rose-50 cursor-pointer transition"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={visibleGroupIds[g.id] !== false}
                          onChange={(e) =>
                            setVisibleGroupIds({
                              ...visibleGroupIds,
                              [g.id]: e.target.checked,
                            })
                          }
                          className="rounded accent-rose-500"
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 shadow-sm"
                          style={{ backgroundColor: g.color }}
                        />
                        <span className="text-xs font-semibold text-slate-800 truncate">
                          {g.name}
                        </span>
                      </div>
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                        style={{ backgroundColor: g.color }}
                      >
                        {g.myRole}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Legenda Kategori & Privasi */}
          <div className="bg-white/70 backdrop-blur-sm rounded-2xl border border-rose-100 p-4 space-y-3 shadow-sm">
            <div className="text-xs font-bold text-rose-500 uppercase tracking-wider">
              Legenda Ikon &amp; Tanda
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-700">
              {EVENT_CATEGORIES.map((c) => (
                <div key={c.value} className="flex items-center gap-1.5">
                  <CategoryIcon category={c.value} className="w-3.5 h-3.5 text-rose-400" />
                  <span className="truncate">{c.label}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-rose-50 pt-2.5 space-y-1.5 text-[11px] text-slate-500">
              <div className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-rose-400" />
                <span>Garis putus-putus = Agenda Pribadi</span>
              </div>
              <div className="flex items-center gap-1.5">
                <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                <span>Abu-abu = Anggota lain sedang sibuk</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="lg:col-span-9">
          {activeTab === "calendar" && (
            <>
            <MonthGrid
              year={year}
              month={month}
              events={filteredEvents}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              onToday={handleToday}
              onSelectDateToAdd={(dateStr) => {
                setEditingEvent(null);
                setEventModalDate(dateStr);
              }}
              onSelectEvent={(ev) => setSelectedEvent(ev)}
            />

            {/* Mobile Legend — below calendar, desktop hidden */}
            <div className="lg:hidden mt-3 bg-white/70 backdrop-blur-sm rounded-2xl border border-rose-100 p-3 shadow-sm">
              <div className="grid grid-cols-3 gap-x-2 gap-y-1.5 text-xs text-slate-700">
                {EVENT_CATEGORIES.map((c) => (
                  <div key={c.value} className="flex items-center gap-1.5 min-w-0">
                    <CategoryIcon category={c.value} className="w-3.5 h-3.5 shrink-0 text-rose-400" />
                    <span className="truncate">{c.label}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-rose-50 mt-2 pt-2 flex flex-wrap gap-3 text-[11px] text-slate-500">
                <div className="flex items-center gap-1">
                  <Lock className="w-3 h-3 text-rose-400" />
                  <span>Putus-putus = Pribadi</span>
                </div>
                <div className="flex items-center gap-1">
                  <EyeOff className="w-3 h-3 text-slate-400" />
                  <span>Abu-abu = Sibuk</span>
                </div>
              </div>
            </div>
            </>
          )}

          {activeTab === "polls" && (
            <PollPanel
              polls={polls}
              groups={groups}
              currentUserId={user.id}
              onRefresh={fetchUserAndData}
              onConverted={() => {
                fetchUserAndData();
                setActiveTab("calendar");
              }}
            />
          )}

          {activeTab === "chat" && (
            <GeneralChatPanel groups={groups} currentUserId={user.id} />
          )}
        </main>
      </div>

      {/* Modals */}
      {eventModalDate && (
        <EventModal
          initialDate={eventModalDate}
          groups={groups}
          editingEvent={editingEvent}
          onClose={() => {
            setEventModalDate(null);
            setEditingEvent(null);
          }}
          onSaved={() => {
            setEventModalDate(null);
            setEditingEvent(null);
            fetchUserAndData();
          }}
        />
      )}

      {selectedEvent && (
        <EventDetailModal
          event={selectedEvent}
          currentUserId={user.id}
          groups={groups}
          onClose={() => setSelectedEvent(null)}
          onEdit={(ev) => {
            setSelectedEvent(null);
            setEditingEvent(ev);
            setEventModalDate(ev.date);
          }}
          onDeleted={() => {
            setSelectedEvent(null);
            fetchUserAndData();
          }}
          onRsvpChanged={async () => {
            await fetchUserAndData();
            setSelectedEvent(null);
          }}
        />
      )}

      {showGroupModal && (
        <GroupManagerModal
          groups={groups}
          currentUserId={user.id}
          onClose={() => setShowGroupModal(false)}
          onUpdated={fetchUserAndData}
        />
      )}
    </div>
  );
}
