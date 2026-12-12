const tints = ["bg-emerald-100", "bg-amber-100", "bg-rose-100", "bg-sky-100", "bg-violet-100", "bg-orange-100"];

function tint(title: string) {
  let h = 0;
  for (const c of title) h = (h * 31 + c.charCodeAt(0)) | 0;
  return tints[Math.abs(h) % tints.length];
}

// A book cover, or a coloured tile with the title when the book has no picture
export default function BookCover({ title, src, className = "h-36 w-24", compact = false }: { title: string; src?: string | null; className?: string; compact?: boolean }) {
  if (src) return <img src={src} alt={title} className={`${className} shrink-0 rounded-md object-cover shadow-sm`} />;
  return (
    <span className={`${className} ${tint(title)} flex shrink-0 items-center justify-center overflow-hidden rounded-md text-center font-serif leading-tight shadow-sm [overflow-wrap:anywhere] ${compact ? "p-1 text-[9px]" : "p-2 text-xs"}`}>
      {title}
    </span>
  );
}
