"use client";
import { useRef, useState } from "react";
import { saveBook } from "@/lib/actions";
import { CONDITIONS, GENRES, LANGUAGES } from "@/lib/book-meta";
import { useI18n } from "@/components/i18n-provider";
import {
  bookLanguage,
  condition as condLabel,
  genre as genreLabel,
} from "@/lib/i18n/labels";
import type { MessageKey } from "@/lib/i18n/types";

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

const ERR = {
  "c.err.signin": 1,
  "c.err.isbn_invalid": 1,
  "c.err.not_found": 1,
  "c.err.lookup_failed": 1,
  "c.err.min_chars": 1,
  "c.err.search_failed": 1,
  "c.err.photo_large": 1,
  "c.err.photo_type": 1,
  "c.err.limit_books": 1,
} as Record<string, number>;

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
  const { t, locale } = useI18n();
  // Server and API errors arrive as short codes
  const err = (code?: string) =>
    t(
      (code && `c.err.${code}` in ERR
        ? `c.err.${code}`
        : "c.err.generic") as MessageKey,
    );
  const [title, setTitle] = useState(book?.title ?? "");
  const [author, setAuthor] = useState(book?.author ?? "");
  const [isbn, setIsbn] = useState(book?.isbn ?? "");
  const [coverUrl, setCoverUrl] = useState(book?.coverUrl ?? "");
  const [msg, setMsg] = useState("");
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const photo = useRef<HTMLInputElement>(null);

  async function lookup() {
    setMsg(t("c.bookForm.lookingUp"));
    const r = await fetch(`/api/isbn?isbn=${encodeURIComponent(isbn)}`);
    const j = await r.json();
    if (!r.ok) return setMsg(err(j.error));
    setTitle(j.title);
    setAuthor(j.author);
    setCoverUrl(j.coverUrl);
    setMsg(t("c.bookForm.found"));
  }

  async function search() {
    if (q.trim().length < 3) return setMsg(err("min_chars"));
    setMsg(t("c.bookForm.searching"));
    setHits([]);
    try {
      const r = await fetch(`/api/book-search?q=${encodeURIComponent(q)}`);
      const j = await r.json();
      if (!r.ok) return setMsg(err(j.error));
      setHits(j.results);
      setMsg(j.results.length ? "" : t("c.bookForm.noMatches"));
    } catch {
      setMsg(err("search_failed"));
    }
  }

  function pick(h: Hit) {
    setTitle(h.title);
    setAuthor(h.author);
    setIsbn(h.isbn);
    setCoverUrl(h.coverUrl);
    setHits([]);
    setMsg(t("c.bookForm.selected"));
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
      setMsg(t("c.bookForm.imageUnreadable"));
      e.target.value = "";
    }
  }

  return (
    <form
      className="form"
      action={async (fd) => {
        const r = await saveBook(fd);
        if (r?.error) {
          setMsg(err(r.error));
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
        {t("c.bookForm.find")}
        <div className="flex gap-2 font-normal">
          <input
            placeholder={t("c.bookForm.searchPlaceholder")}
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
            {t("c.bookForm.search")}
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
        {t("c.bookForm.orIsbn")}
        <div className="flex gap-2 font-normal">
          <input
            name="isbn"
            placeholder={t("c.bookForm.isbnPlaceholder")}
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
            {t("c.bookForm.lookup")}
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
          alt={t("c.bookForm.cover")}
          className="h-32 w-auto self-start rounded-md shadow-sm"
        />
      )}
      <label className="field">
        {t("c.bookForm.title")}
        <input
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </label>
      <label className="field">
        {t("c.bookForm.author")}
        <input
          name="author"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          required
        />
      </label>
      <label className="field">
        {t("c.bookForm.condition")}
        <select name="condition" defaultValue={book?.condition ?? "Good"}>
          {CONDITIONS.map((c) => (
            <option key={c} value={c}>
              {condLabel(t, c)}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="field">
          {t("c.bookForm.language")}
          <select
            name="language"
            defaultValue={book ? (book.language ?? "") : "English"}
          >
            <option value="">{t("c.bookForm.notSpecified")}</option>
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {bookLanguage(l, locale, t)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          {t("c.bookForm.genre")}
          <select name="genre" defaultValue={book?.genre ?? ""}>
            <option value="">{t("c.bookForm.notSpecified")}</option>
            {GENRES.map((g) => (
              <option key={g} value={g}>
                {genreLabel(t, g)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        {t("c.bookForm.edition")}{" "}
        <span className="muted">{t("c.bookForm.optional")}</span>
        <input
          name="edition"
          maxLength={100}
          defaultValue={book?.edition ?? ""}
          placeholder={t("c.bookForm.editionPlaceholder")}
        />
      </label>
      <label className="field">
        {t("c.bookForm.photo")}
        <input
          ref={photo}
          name="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={onPhoto}
          className="border-0 bg-transparent px-0 font-normal file:mr-3 file:rounded-md file:border-0 file:bg-gray-200 file:px-3 file:py-1.5 file:text-sm file:text-gray-900 hover:file:bg-gray-300"
        />
      </label>
      <button>{book ? t("c.bookForm.save") : t("c.bookForm.add")}</button>
    </form>
  );
}
