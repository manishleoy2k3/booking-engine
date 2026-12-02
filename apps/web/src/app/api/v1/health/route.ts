import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  let dbStatus: "connected" | "unconfigured" | "error" = "unconfigured";

  if (process.env.DATABASE_URL) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbStatus = "connected";
    } catch {
      dbStatus = "error";
    }
  }

  return NextResponse.json({
    status: "ok",
    service: "hotelflow-api",
    version: "v1",
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
}
