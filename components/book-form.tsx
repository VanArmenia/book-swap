"use client";
import { useRef, useState } from "react";
import { saveBook } from "@/lib/actions";
import { GENRES, LANGUAGES } from "@/lib/book-meta";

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
  language?: string | null;
  genre?: string | null;
  edition?: string | null;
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
        const r = await saveBook(fd);
        if (r?.error) {
          setMsg(r.error);
          return;
        }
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
      <label className="field">
        Find your book
        <div className="flex gap-2 font-normal">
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
            className="min-w-0 flex-1"
          />
          <button
            type="button"
            onClick={search}
            className="btn-outline shrink-0"
          >
            Search
          </button>
        </div>
      </label>
      {hits.length > 0 && (
        <ul className="max-h-80 divide-y divide-gray-100 overflow-y-auto rounded-xl border border-gray-200 bg-white">
          {hits.map((h) => (
            <li key={h.id}>
              <button
                type="button"
                onClick={() => pick(h)}
                className="flex w-full items-center gap-3 rounded-none bg-transparent p-2 text-left font-normal text-gray-900 hover:bg-gray-100"
              >
                {h.coverUrl ? (
                  <img
                    src={h.coverUrl}
                    alt=""
                    className="h-12 w-8 rounded object-cover"
                  />
                ) : (
                  <span className="h-12 w-8 rounded bg-gray-200" />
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
      <label className="field">
        Or look up by ISBN
        <div className="flex gap-2 font-normal">
          <input
            name="isbn"
            placeholder="ISBN (optional)"
            value={isbn}
            onChange={(e) => setIsbn(e.target.value)}
            className="min-w-0 flex-1"
          />
          <button
            type="button"
            onClick={lookup}
            disabled={!isbn.trim()}
            className="btn-outline shrink-0"
          >
            Look up
          </button>
        </div>
      </label>
      {msg && (
        <p className="text-sm text-gray-600" role="status">
          {msg}
        </p>
      )}
      {coverUrl && (
        <img
          src={coverUrl}
          alt="Cover"
          className="h-32 w-auto self-start rounded-md shadow-sm"
        />
      )}
      <label className="field">
        Title
        <input
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </label>
      <label className="field">
        Author
        <input
          name="author"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          required
        />
      </label>
      <label className="field">
        Condition
        <select name="condition" defaultValue={book?.condition ?? "Good"}>
          <option>New</option>
          <option>Good</option>
          <option>Worn</option>
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="field">
          Language
          <select
            name="language"
            defaultValue={book ? (book.language ?? "") : "English"}
          >
            <option value="">Not specified</option>
            {LANGUAGES.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Genre
          <select name="genre" defaultValue={book?.genre ?? ""}>
            <option value="">Not specified</option>
            {GENRES.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        Edition <span className="muted">(optional)</span>
        <input
          name="edition"
          maxLength={100}
          defaultValue={book?.edition ?? ""}
          placeholder="e.g. Paperback, 2nd edition, 2015"
        />
      </label>
      <label className="field">
        Photo of your copy (optional)
        <input
          ref={photo}
          name="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onPhoto}
          className="border-0 bg-transparent px-0 font-normal file:mr-3 file:rounded-md file:border-0 file:bg-gray-200 file:px-3 file:py-1.5 file:text-sm file:text-gray-900 hover:file:bg-gray-300"
        />
      </label>
      <button>{book ? "Save changes" : "Add book"}</button>
    </form>
  );
}
