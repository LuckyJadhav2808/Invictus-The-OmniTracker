import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Announcement } from "@/models/Announcement";
import { verifyAdminRequest } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

// GET /api/admin/announcement - Get current active announcement from MongoDB (Public)
export async function GET() {
  try {
    await connectToDatabase();
    const activeAnn = await Announcement.findOne({ active: true }).sort({ createdAt: -1 }).lean();
    if (!activeAnn) {
      return NextResponse.json(null);
    }
    return NextResponse.json({
      id: String(activeAnn._id),
      message: activeAnn.message,
      type: activeAnn.type || "info",
      active: activeAnn.active,
      createdBy: activeAnn.createdBy,
      createdAt: activeAnn.createdAt
        ? new Date(activeAnn.createdAt).toISOString()
        : new Date().toISOString(),
    });
  } catch (err: unknown) {
    console.error("GET /api/admin/announcement Error:", err);
    return NextResponse.json(
      { error: getErrorMessage(err, "Failed to fetch announcement") },
      { status: 500 }
    );
  }
}

// POST /api/admin/announcement - Publish or Clear global announcement in MongoDB (Admin Only)
export async function POST(req: NextRequest) {
  try {
    const auth = await verifyAdminRequest(req);
    if (!auth.isAdmin) {
      return NextResponse.json({ error: auth.error }, { status: auth.status || 403 });
    }

    await connectToDatabase();
    const body = await req.json();
    const { message, type, createdBy, clear } = body;

    // Deactivate all previous announcements first
    await Announcement.updateMany({}, { active: false });

    if (clear || !message || !String(message).trim()) {
      return NextResponse.json({ success: true, message: "Announcement banner cleared." });
    }

    const newAnn = await Announcement.create({
      message: String(message).trim(),
      type: type || "info",
      active: true,
      createdBy: createdBy || "Admin",
      createdAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      announcement: {
        id: newAnn._id.toString(),
        message: newAnn.message,
        type: newAnn.type,
        active: newAnn.active,
        createdBy: newAnn.createdBy,
        createdAt: newAnn.createdAt,
      },
    });
  } catch (err: unknown) {
    console.error("POST /api/admin/announcement Error:", err);
    return NextResponse.json(
      { error: getErrorMessage(err, "Failed to publish announcement") },
      { status: 500 }
    );
  }
}
