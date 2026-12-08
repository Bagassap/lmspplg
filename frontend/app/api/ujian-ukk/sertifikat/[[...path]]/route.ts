import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const BACKEND = process.env.BACKEND_URL || "http://localhost:3001";

type Ctx = { params: Promise<{ path?: string[] }> };

async function teruskan(request: Request, ctx: Ctx, method: "GET" | "POST" | "PUT") {
  const token = (await cookies()).get("token")?.value;
  if (!token) return NextResponse.json({ message: "Tidak terautentikasi" }, { status: 401 });
  const { path = [] } = await ctx.params;
  const sub = path.map(encodeURIComponent).join("/");
  const qs = new URL(request.url).search;
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  let body: string | undefined;
  if (method !== "GET") {
    headers["Content-Type"] = "application/json";
    body = await request.text();
  }
  let res: Response;
  try {
    res = await fetch(`${BACKEND}/api/ujian-ukk/sertifikat${sub ? `/${sub}` : ""}${qs}`, { method, headers, body, cache: "no-store" });
  } catch {
    return NextResponse.json({ message: "Server tidak dapat dijangkau" }, { status: 502 });
  }
  const tipe = res.headers.get("content-type") ?? "";
  if (res.ok && tipe.includes("application/pdf") && res.body) {
    const h = new Headers();
    h.set("Content-Type", "application/pdf");
    h.set("Content-Disposition", res.headers.get("content-disposition") ?? 'inline; filename="Sertifikat_UKK.pdf"');
    h.set("Cache-Control", "no-store");
    return new NextResponse(res.body, { status: 200, headers: h });
  }
  const data = await res.json().catch(() => null);
  return NextResponse.json(data ?? { message: res.ok ? "OK" : "Permintaan gagal" }, { status: res.status });
}

export function GET(request: Request, ctx: Ctx) { return teruskan(request, ctx, "GET"); }
export function POST(request: Request, ctx: Ctx) { return teruskan(request, ctx, "POST"); }
export function PUT(request: Request, ctx: Ctx) { return teruskan(request, ctx, "PUT"); }
