import { z } from "zod";

// Auth Schemas
export const LoginSchema = z.object({
  email: z.string().email("Email harus valid").toLowerCase(),
  password: z.string().min(1, "Password wajib diisi"),
});

export const RegisterSchema = z.object({
  name: z.string().min(1, "Nama wajib diisi").max(100),
  email: z.string().email("Email harus valid").toLowerCase(),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter")
    .regex(/[A-Z]/, "Password harus mengandung huruf besar")
    .regex(/[0-9]/, "Password harus mengandung angka"),
});

export type LoginInput = z.infer<typeof LoginSchema>;
export type RegisterInput = z.infer<typeof RegisterSchema>;

// Event Schemas
export const EventSchema = z.object({
  title: z.string().min(1, "Judul wajib diisi").max(200),
  description: z.string().max(1000).default(""),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Format jam harus HH:mm").nullable().optional(),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "Format jam harus HH:mm").nullable().optional(),
  location: z.string().max(200).default(""),
  visibility: z.enum(["PRIVATE", "BUSY_ONLY", "GROUP_SHARED"]).default("PRIVATE"),
  category: z.enum(["GENERAL", "HEALTH", "FOOD", "TRAVEL", "SPORTS", "CELEBRATION"]).default("GENERAL"),
  groupId: z.string().nullable().optional(),
});

export type EventInput = z.infer<typeof EventSchema>;

// Group Schemas
export const GroupSchema = z.object({
  name: z.string().min(1, "Nama grup wajib diisi").max(100),
  description: z.string().max(500).default(""),
  color: z.string().regex(/^#[0-9A-F]{6}$/i, "Warna harus format hex").default("#10b981"),
});

export type GroupInput = z.infer<typeof GroupSchema>;

export const JoinGroupSchema = z.object({
  inviteCode: z.string().min(1, "Kode undangan wajib diisi"),
});

export type JoinGroupInput = z.infer<typeof JoinGroupSchema>;

// Poll Schemas
export const PollSchema = z.object({
  title: z.string().min(1, "Judul polling wajib diisi").max(200),
  description: z.string().max(500).default(""),
  category: z.enum(["GENERAL", "HEALTH", "FOOD", "TRAVEL", "SPORTS", "CELEBRATION"]).default("GENERAL"),
  options: z
    .array(
      z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
        startTime: z.string().regex(/^\d{2}:\d{2}$/, "Format jam harus HH:mm").nullable().optional(),
        endTime: z.string().regex(/^\d{2}:\d{2}$/, "Format jam harus HH:mm").nullable().optional(),
      })
    )
    .min(2, "Minimal 2 opsi polling"),
  groupId: z.string().min(1, "Grup wajib dipilih"),
});

export type PollInput = z.infer<typeof PollSchema>;

// Chat Schemas
export const ChatMessageSchema = z.object({
  content: z.string().min(1, "Pesan wajib diisi").max(1000),
  groupId: z.string().min(1),
  eventId: z.string().nullable().optional(),
});

export type ChatMessageInput = z.infer<typeof ChatMessageSchema>;

// RSVP Schema
export const RSVPSchema = z.object({
  status: z.enum(["GOING", "MAYBE", "NOT_GOING"]),
});

export type RSVPInput = z.infer<typeof RSVPSchema>;

// Member Role Schema
export const ChangeMemberRoleSchema = z.object({
  role: z.enum(["ADMIN", "MEMBER", "VIEWER"]),
});

export type ChangeMemberRoleInput = z.infer<typeof ChangeMemberRoleSchema>;
