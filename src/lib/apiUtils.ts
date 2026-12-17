import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function handleValidationError(error: ZodError) {
  const message = error.errors[0]?.message || "Data tidak valid";
  return NextResponse.json(
    { error: message },
    { status: 400 }
  );
}

export function handleUnauthorized() {
  return NextResponse.json(
    { error: "Unauthorized" },
    { status: 401 }
  );
}

export function handleForbidden() {
  return NextResponse.json(
    { error: "Anda tidak memiliki akses ke resource ini" },
    { status: 403 }
  );
}

export function handleNotFound(resource: string) {
  return NextResponse.json(
    { error: `${resource} tidak ditemukan` },
    { status: 404 }
  );
}

export function handleServerError(err: unknown) {
  console.error("Server error:", err);
  const message = err instanceof Error ? err.message : "Terjadi kesalahan server";
  return NextResponse.json(
    { error: message },
    { status: 500 }
  );
}
