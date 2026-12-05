import { NextResponse } from "next/server";

function getSafeCloudinaryIconUrls(rawIcon: string | null): { icon192: string; icon512: string } | null {
  if (!rawIcon) return null;
  try {
    const parsed = new URL(rawIcon);
    if (parsed.protocol !== "https:" || !parsed.hostname.endsWith("cloudinary.com")) {
      return null;
    }
    const marker = "/image/upload/";
    if (!parsed.pathname.includes(marker)) {
      return { icon192: rawIcon, icon512: rawIcon };
    }
    const icon192 = rawIcon.replace(marker, `${marker}w_192,h_192,c_fill,f_png/`);
    const icon512 = rawIcon.replace(marker, `${marker}w_512,h_512,c_fill,f_png/`);
    return { icon192, icon512 };
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const rawName = (searchParams.get("name") || "").trim().slice(0, 30);
  const shortName = rawName || "Kala";

  const rawTheme = searchParams.get("theme") || "";
  const themeColor = /^#[0-9A-Fa-f]{6}$/.test(rawTheme) ? rawTheme : "#6B46C1";

  const customIcons = getSafeCloudinaryIconUrls(searchParams.get("icon"));

  const icons = customIcons
    ? [
        {
          src: customIcons.icon192,
          sizes: "192x192",
          type: "image/png",
          purpose: "any maskable",
        },
        {
          src: customIcons.icon512,
          sizes: "512x512",
          type: "image/png",
          purpose: "any maskable",
        },
      ]
    : [
        {
          src: "/icons/icon-192x192.png",
          sizes: "192x192",
          type: "image/png",
        },
        {
          src: "/icons/icon-512x512.png",
          sizes: "512x512",
          type: "image/png",
        },
      ];

  const manifest = {
    name: `${shortName} — Your Private Space, Together`,
    short_name: shortName,
    description: "Ruang privat dan aman eksklusif untuk pasangan.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7FAFC",
    theme_color: themeColor,
    orientation: "portrait",
    icons,
  };

  return NextResponse.json(manifest, {
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
