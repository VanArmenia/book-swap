export const LANGUAGES = [
  "English", "German", "French", "Spanish", "Italian", "Portuguese", "Dutch", "Polish", "Russian",
  "Ukrainian", "Turkish", "Arabic", "Chinese", "Japanese", "Other",
] as const;

export const GENRES = [
  "Fiction", "Mystery & thriller", "Science fiction & fantasy", "Romance", "Historical fiction", "Young adult",
  "Children's", "Comics & graphic novels", "Poetry & drama", "Non-fiction", "Biography & memoir", "Science & nature",
  "History", "Philosophy & religion", "Cooking & lifestyle", "Travel", "Art & design", "Other",
] as const;

export const CONDITIONS = ["New", "Good", "Worn"] as const;

export const oneOf = <T extends readonly string[]>(list: T, v: unknown): T[number] | "" =>
  typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T[number]) : "";
