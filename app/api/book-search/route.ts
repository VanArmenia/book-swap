import { NextResponse } from "next/server";
import { getUser } from "@/lib/session";

type Doc = {
  key: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  isbn?: string[];
  cover_i?: number;
};

export async function GET(req: Request) {
  if (!(await getUser()))
    return NextResponse.json({ error: "signin" }, { status: 401 });
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 100);
  if (q.length < 3)
    return NextResponse.json({ error: "min_chars" }, { status: 400 });
  try {
    const params = new URLSearchParams({
      q,
      limit: "10",
      fields: "key,title,author_name,first_publish_year,isbn,cover_i",
    });
    const r = await fetch(`https://openlibrary.org/search.json?${params}`, {
      headers: { "User-Agent": "BookSwap/1.0" },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw new Error(`Open Library ${r.status}`);
    const { docs = [] } = (await r.json()) as { docs?: Doc[] };
    const results = docs
      .filter((d) => d.title)
      .map((d) => ({
        id: d.key,
        title: d.title!,
        author: (d.author_name ?? []).slice(0, 3).join(", "),
        year: d.first_publish_year,
        isbn: d.isbn?.find((i) => i.length === 13) ?? d.isbn?.[0] ?? "",
        coverUrl: d.cover_i
          ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg`
          : "",
      }));
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ error: "search_failed" }, { status: 502 });
  }
}
