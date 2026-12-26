import { NextResponse } from "next/server";
import { getUser } from "@/lib/session";

export async function GET(req: Request) {
  if (!(await getUser()))
    return NextResponse.json({ error: "signin" }, { status: 401 });
  const isbn = (new URL(req.url).searchParams.get("isbn") ?? "")
    .replace(/[^0-9Xx]/g, "")
    .toUpperCase();
  if (isbn.length !== 10 && isbn.length !== 13)
    return NextResponse.json({ error: "isbn_invalid" }, { status: 400 });
  try {
    const r = await fetch(
      `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`,
      {
        headers: { "User-Agent": "BookSwap/1.0" },
        signal: AbortSignal.timeout(8000),
      },
    );
    const json = (await r.json()) as Record<
      string,
      {
        title?: string;
        authors?: { name: string }[];
        cover?: { medium?: string };
      }
    >;
    const b = json[`ISBN:${isbn}`];
    if (!b?.title)
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    const cover = b.cover?.medium;
    return NextResponse.json({
      title: b.title,
      author: (b.authors ?? []).map((a) => a.name).join(", "),
      coverUrl: cover?.startsWith("https://covers.openlibrary.org/")
        ? cover
        : "",
    });
  } catch {
    return NextResponse.json({ error: "lookup_failed" }, { status: 502 });
  }
}
