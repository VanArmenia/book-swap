import { ImageResponse } from "next/og";
import { db } from "@/lib/db";

export const alt = "A book offered for a swap on BookSwap";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Preview picture shown when a book link is shared
export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const book = await db.book.findFirst({
    where: {
      id: (await params).id,
      owner: { suspendedAt: null, deletedAt: null },
    },
    select: {
      title: true,
      author: true,
      condition: true,
      language: true,
      owner: { select: { city: true } },
    },
  });
  const title = book?.title ?? "BookSwap";
  const lines = book
    ? [
        book.author,
        [book.condition, book.language, book.owner.city]
          .filter(Boolean)
          .join(" · "),
      ]
    : ["Swap the books you've read"];
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#065f46",
        color: "white",
        padding: 72,
      }}
    >
      <div style={{ fontSize: 36, opacity: 0.85 }}>BookSwap</div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            fontSize: title.length > 50 ? 56 : 76,
            fontWeight: 700,
            lineHeight: 1.1,
          }}
        >
          {title.length > 90 ? `${title.slice(0, 87)}…` : title}
        </div>
        {lines.map((l, i) => (
          <div
            key={i}
            style={{
              fontSize: i === 0 ? 40 : 30,
              marginTop: 20,
              opacity: i === 0 ? 0.95 : 0.75,
            }}
          >
            {l}
          </div>
        ))}
      </div>
      <div style={{ fontSize: 30, opacity: 0.85 }}>Up for a swap</div>
    </div>,
    size,
  );
}
