import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { getAdminFromCookies } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const admin = await getAdminFromCookies();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") || "json";
    const customUrl = searchParams.get("url")?.trim();

    const slug = (process.env.NEXT_PUBLIC_PROFILE_SLUG || "vrushal").toLowerCase();
    const requestOrigin = new URL(request.url).origin;
    const baseUrl = (
      process.env.NEXT_PUBLIC_APP_URL || requestOrigin
    ).replace(/\/$/, "");

    let targetUrl = `${baseUrl}/profile/${slug}`;
    if (customUrl && /^https?:\/\//i.test(customUrl)) {
      targetUrl = customUrl;
    }

    if (format === "png") {
      const buffer = await QRCode.toBuffer(targetUrl, {
        type: "png",
        width: 600,
        margin: 2,
        color: {
          dark: "#0f172a",
          light: "#ffffff",
        },
      });

      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          "Content-Type": "image/png",
          "Content-Disposition": `attachment; filename="progresshub-${slug}-qr.png"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const dataUrl = await QRCode.toDataURL(targetUrl, {
      width: 500,
      margin: 2,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    });

    return NextResponse.json({ dataUrl, targetUrl, slug });
  } catch (error) {
    console.error("GET /api/qr error:", error);
    return NextResponse.json(
      { error: "Failed to generate QR code" },
      { status: 500 }
    );
  }
}
