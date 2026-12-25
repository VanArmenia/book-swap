import type { en } from "./messages/en";

type En = typeof en;
// English writes plurals as key_one / key_other. Other languages may also need _zero, _two, _few and _many.
type PluralBase = { [K in keyof En]: K extends `${infer B}_one` ? B : never }[keyof En];
export type Dictionary = Partial<Record<keyof En | `${PluralBase}_${"zero" | "two" | "few" | "many"}`, string>>;

// Keys as used in code: plural variants are addressed by their base key, e.g. t("swaps.count", { count: 3 })
export type MessageKey = { [K in keyof En]: K extends `${infer B}_${"one" | "other"}` ? B : K }[keyof En];
