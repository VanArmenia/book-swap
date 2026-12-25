import type { ReactNode } from "react";

// Turns "Log in <a>here</a> now" into pieces, wrapping the tagged part with the given function.
// Lets translations put links anywhere in the sentence.
export function rich(text: string, tags: Record<string, (inner: string) => ReactNode>): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /<(\w+)>(.*?)<\/\1>/gs;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const wrap = tags[m[1]];
    out.push(wrap ? <span key={m.index}>{wrap(m[2])}</span> : m[2]);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
