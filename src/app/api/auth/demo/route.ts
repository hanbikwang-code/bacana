import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";

export async function POST() {
  try {
    let demoUser = await prisma.user.findUnique({
      where: { email: "budi@demo.com" },
    });

    if (!demoUser) {
      const passwordHash = await hashPassword("demo1234");
      demoUser = await prisma.user.create({
        data: {
          name: "Budi Santoso",
          email: "budi@demo.com",
          passwordHash,
          avatarColor: "#6366f1",
        },
      });

      const sari = await prisma.user.create({
        data: {
          name: "Sari Wijaya",
          email: "sari@demo.com",
          passwordHash,
          avatarColor: "#ec4899",
        },
      });

      const now = new Date();
      const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

      const liburanGroup = await prisma.group.create({
        data: {
          name: "Grup Liburan Bandung",
          description: "Koordinasi jalan-jalan akhir tahun bareng teman kuliah",
          color: "#0ea5e9",
          inviteCode: "LIBUR1",
          members: {
            create: [
              { userId: demoUser.id, role: "ADMIN" },
              { userId: sari.id, role: "MEMBER" },
            ],
          },
        },
      });

      const futsalGroup = await prisma.group.create({
        data: {
          name: "Tim Futsal Minggu",
          description: "Jadwal sparring & main rutin tiap pekan",
          color: "#f97316",
          inviteCode: "FUTSAL",
          members: {
            create: [
              { userId: demoUser.id, role: "MEMBER" },
              { userId: sari.id, role: "ADMIN" },
            ],
          },
        },
      });

      // Private event
      await prisma.event.create({
        data: {
          title: "Kontrol Dokter Gigi",
          description: "Agenda pribadi di klinik pusat",
          date: `${ym}-08`,
          startTime: "10:00",
          endTime: "11:30",
          location: "Klinik Sehat",
          visibility: "PRIVATE",
          category: "GENERAL",
          creatorId: demoUser.id,
        },
      });

      // Busy-only event from Sari in Liburan Group
      await prisma.event.create({
        data: {
          title: "Meeting Klien Penting",
          description: "Rahasia kantor Sari",
          date: `${ym}-12`,
          startTime: "13:00",
          endTime: "15:00",
          visibility: "BUSY_ONLY",
          category: "GENERAL",
          creatorId: sari.id,
          groupId: liburanGroup.id,
        },
      });

      // Group Shared Events
      const weddingEvent = await prisma.event.create({
        data: {
          title: "Pernikahan Andi & Rina",
          description: "Dresscode batik, kumpul di lobby jam 10.30",
          date: `${ym}-14`,
          startTime: "11:00",
          endTime: "14:00",
          location: "Gedung Sasana Budaya",
          visibility: "GROUP_SHARED",
          category: "FORMAL",
          creatorId: sari.id,
          groupId: liburanGroup.id,
        },
      });

      await prisma.event.create({
        data: {
          title: "Sparring Futsal Lapangan B",
          description: "Bawa jersey warna biru & air minum",
          date: `${ym}-18`,
          startTime: "19:00",
          endTime: "21:00",
          location: "GOR Nusantara",
          visibility: "GROUP_SHARED",
          category: "SPORTS",
          creatorId: demoUser.id,
          groupId: futsalGroup.id,
        },
      });

      await prisma.event.create({
        data: {
          title: "Roadtrip Lembang",
          description: "Berangkat pagi dari Jakarta jam 06.00",
          date: `${ym}-21`,
          startTime: "06:00",
          endTime: "20:00",
          location: "Lembang, Bandung",
          visibility: "GROUP_SHARED",
          category: "TRAVEL",
          creatorId: demoUser.id,
          groupId: liburanGroup.id,
        },
      });

      // Sample Poll
      await prisma.schedulePoll.create({
        data: {
          groupId: liburanGroup.id,
          creatorId: demoUser.id,
          title: "Makan Malam Tahun Baru",
          description: "Pilih tanggal yang paling banyak bisa hadir",
          category: "GENERAL",
          options: {
            create: [
              { date: `${ym}-26`, startTime: "19:00" },
              { date: `${ym}-27`, startTime: "19:00" },
              { date: `${ym}-28`, startTime: "19:00" },
            ],
          },
        },
      });

      // Sample Chat Messages
      await prisma.chatMessage.create({
        data: {
          groupId: liburanGroup.id,
          userId: sari.id,
          content: "Halo semua! Jangan lupa isi voting tanggal makan malam ya.",
        },
      });
      await prisma.chatMessage.create({
        data: {
          groupId: liburanGroup.id,
          eventId: weddingEvent.id,
          userId: sari.id,
          content: "Untuk nikahan Andi, kita barengan naik 1 mobil aja gimana?",
        },
      });
    }

    setSessionCookie(demoUser.id);
    return NextResponse.json({
      user: {
        id: demoUser.id,
        name: demoUser.name,
        email: demoUser.email,
        avatarColor: demoUser.avatarColor,
      },
    });
  } catch (err) {
    console.error("Demo login error:", err);
    return NextResponse.json(
      { error: "Gagal memuat akun demo." },
      { status: 500 }
    );
  }
}
