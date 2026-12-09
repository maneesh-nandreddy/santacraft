import { fillTemplate } from "./whatsapp";

export interface NoteInput {
  colleague: string;
  likes: string[];
  likesOther?: string | null;
  funnyDetail?: string | null;
  buyer?: string;
}

const joinNice = (xs: string[]) =>
  xs.length <= 1 ? (xs[0] ?? "") : xs.length === 2 ? `${xs[0]} and ${xs[1]}` : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

/** Build the draft gift note from an editable template. No AI – just placeholders. */
export function buildGiftNote(template: string, input: NoteInput): string {
  const likes = [...input.likes.filter((l) => l !== "Other"), ...(input.likesOther ? [input.likesOther] : [])].map((l) => l.toLowerCase());
  const likesList = joinNice(likes) || "good vibes";
  const funny = input.funnyDetail?.trim();
  return fillTemplate(template, {
    colleague: input.colleague,
    buyer: input.buyer ?? "",
    likes_list: likesList,
    likes_phrase: likes.length ? `with your love for ${likesList}` : "with your good vibes",
    funny_line: funny ? `We all remember: ${funny.replace(/[.!\s]+$/, "")}.` : "You make work way more fun.",
    funny: funny ?? "",
  }).replace(/\s{2,}/g, " ").trim();
}
