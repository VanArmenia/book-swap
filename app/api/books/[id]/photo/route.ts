import { db } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const photo = await db.bookPhoto.findUnique({ where: { bookId: id } });
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(photo.data) as unknown as BodyInit, {
    headers: { "Content-Type": photo.mime, "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=3600" },
  });
}
