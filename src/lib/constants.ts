export const EVENT_CATEGORIES = [
  { value: "GENERAL",     label: "Umum",              color: "#64748b" },
  { value: "HEALTH",      label: "Kesehatan",          color: "#ef4444" },
  { value: "FOOD",        label: "Makan & Nongkrong",  color: "#f59e0b" },
  { value: "TRAVEL",      label: "Liburan",            color: "#0ea5e9" },
  { value: "SPORTS",      label: "Olahraga",           color: "#f97316" },
  { value: "CELEBRATION", label: "Perayaan",           color: "#ec4899" },
] as const;

export const EVENT_VISIBILITIES = [
  {
    value: "PRIVATE",
    label: "Pribadi (Hanya Saya)",
    description: "Hanya terlihat di kalender pribadi Anda",
  },
  {
    value: "BUSY_ONLY",
    label: "Tampilkan Sibuk ke Grup",
    description: "Anggota grup hanya melihat Anda sibuk tanpa detail acara",
  },
  {
    value: "GROUP_SHARED",
    label: "Agenda Grup (Terbuka)",
    description: "Seluruh detail acara terlihat oleh anggota grup",
  },
] as const;

export const GROUP_COLORS = [
  "#10b981", // Emerald
  "#f59e0b", // Amber
  "#ec4899", // Pink
  "#8b5cf6", // Violet
  "#06b6d4", // Cyan
  "#ef4444", // Red
  "#3b82f6", // Blue
];

export const AVATAR_COLORS = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#0ea5e9",
  "#8b5cf6",
];
