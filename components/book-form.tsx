"use client";
import { useRef, useState } from "react";
import { saveBook } from "@/lib/actions";

type Hit = {
  id: string;
  title: string;
  author: string;
  year?: number;
  isbn: string;
  coverUrl: string;
};
type Book = {
  id: string;
  title: string;
  author: string;
  isbn: string | null;
  condition: string;
  coverUrl: string | null;
};

async function shrink(file: File): Promise<File> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 800 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) =>
    canvas.toBlob(r, "image/jpeg", 0.8),
  );
  return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
}

export default function BookForm({ book }: { book?: Book }) {
  const [title, setTitle] = useState(book?.title ?? "");
  const [author, setAuthor] = useState(book?.author ?? "");
  const [isbn, setIsbn] = useState(book?.isbn ?? "");
  const [coverUrl, setCoverUrl] = useState(book?.coverUrl ?? "");
  const [msg, setMsg] = useState("");
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const photo = useRef<HTMLInputElement>(null);

  async function lookup() {
    setMsg("Looking up…");
    const r = await fetch(`/api/isbn?isbn=${encodeURIComponent(isbn)}`);
    const j = await r.json();
    if (!r.ok) return setMsg(j.error ?? "Lookup failed");
    setTitle(j.title);
    setAuthor(j.author);
    setCoverUrl(j.coverUrl);
    setMsg("Found it. Check the details below.");
  }

  async function search() {
    if (q.trim().length < 3) return setMsg("Type at least 3 characters");
    setMsg("Searching…");
    setHits([]);
    try {
      const r = await fetch(`/api/book-search?q=${encodeURIComponent(q)}`);
      const j = await r.json();
      if (!r.ok) return setMsg(j.error ?? "Search failed");
      setHits(j.results);
      setMsg(j.results.length ? "" : "No matches. Enter the details by hand.");
    } catch {
      setMsg("Search failed, enter details by hand");
    }
  }

  function pick(h: Hit) {
    setTitle(h.title);
    setAuthor(h.author);
    setIsbn(h.isbn);
    setCoverUrl(h.coverUrl);
    setHits([]);
    setMsg("Selected. Check the details below.");
  }

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const small = await shrink(file);
      const dt = new DataTransfer();
      dt.items.add(small);
      e.target.files = dt.files;
    } catch {
      setMsg("Could not read that image");
      e.target.value = "";
    }
  }

  return (
    <form
      className="form"
      action={async (fd) => {
        await saveBook(fd);
        if (!book) {
          setTitle("");
          setAuthor("");
          setIsbn("");
          setCoverUrl("");
          setMsg("");
          if (photo.current) photo.current.value = "";
        }
      }}
    >
      <input type="hidden" name="id" value={book?.id ?? ""} />
      <input type="hidden" name="coverUrl" value={coverUrl} />
      <div className="flex gap-2">
        <input
          placeholder="Search by title or author"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              search();
            }
          }}
          className="flex-1"
        />
        <button type="button" onClick={search}>
          Search
        </button>
      </div>
      {hits.length > 0 && (
        <ul className="border border-gray-200 rounded divide-y max-h-80 overflow-y-auto">
          {hits.map((h) => (
            <li key={h.id}>
              <button
                type="button"
                onClick={() => pick(h)}
                className="w-full flex gap-3 items-center p-2 text-left bg-transparent text-inherit hover:bg-gray-100"
              >
                {h.coverUrl ? (
                  <img
                    src={h.coverUrl}
                    alt=""
                    className="h-12 w-8 object-cover rounded"
                  />
                ) : (
                  <span className="h-12 w-8 bg-gray-200 rounded" />
                )}
                <span>
                  <b>{h.title}</b>
                  <br />
                  <span className="text-sm text-gray-600">
                    {h.author}
                    {h.year ? ` · ${h.year}` : ""}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-gray-500">or use an ISBN:</p>
      <div className="flex gap-2">
        <input
          name="isbn"
          placeholder="ISBN (optional)"
          value={isbn}
          onChange={(e) => setIsbn(e.target.value)}
          className="flex-1"
        />
        <button type="button" onClick={lookup} disabled={!isbn.trim()}>
          Look up
        </button>
      </div>
      {msg && <p className="text-sm text-gray-600">{msg}</p>}
      {coverUrl && (
        <img
          src={coverUrl}
          alt="Cover"
          className="h-32 w-auto self-start rounded"
        />
      )}
      <input
        name="title"
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />
      <input
        name="author"
        placeholder="Author"
        value={author}
        onChange={(e) => setAuthor(e.target.value)}
        required
      />
      <select name="condition" defaultValue={book?.condition ?? "Good"}>
        <option>New</option>
        <option>Good</option>
        <option>Worn</option>
      </select>
      <label className="text-sm">
        Photo of your copy (optional)
        <input
          ref={photo}
          name="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onPhoto}
          className="block mt-1"
        />
      </label>
      <button>{book ? "Save changes" : "Add book"}</button>
    </form>
  );
}
