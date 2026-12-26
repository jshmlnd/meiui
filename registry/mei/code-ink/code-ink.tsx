import { Fragment } from "react";

// shortcut: it colors by pattern, without understanding the code. For exact colors in every language, use Shiki.
const words = (list: string) => `\\b(?:${list.replaceAll(" ", "|")})\\b`;
const strings = String.raw`"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?`;
const parts = (part: { note: string; text?: string; key: string; name?: string; tag?: string; type?: string }) =>
  [["note", part.note], ["name", part.name], ["text", part.text ?? strings], ["tag", part.tag], ["key", part.key], ["number", String.raw`\b(?:0x[\da-f]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)\w*`], ["call", String.raw`[A-Za-z_$][\w$]*(?=\s*\()`], ["type", part.type ?? String.raw`\b[A-Z]\w*`]]
    .filter(([, pattern]) => pattern).map(([name, pattern]) => `(?<${name}>${pattern})`).join("|");

const slashes = String.raw`\/\/.*|\/\*[\s\S]*?(?:\*\/|$)`;
const script = parts({ note: slashes, text: `${strings}|${String.raw`\`(?:\\.|[^\`\\])*\`?`}`, tag: String.raw`(?<=<\/?)[A-Za-z][\w.-]*(?=[\s/>])`, key: words("abstract as async await break case catch class const continue default delete do else enum export extends false finally for from function if implements import in instanceof interface keyof let new null of package private protected public readonly return satisfies static super switch this throw true try type typeof undefined var void while yield") });
const kinds: [RegExp, string, string?][] = [
  [/^(js|jsx|ts|tsx|mjs|cjs|mts|javascript|typescript|vue|svelte)$/, script],
  [/^(jsonc?|json5)$/, parts({ note: slashes, name: String.raw`"(?:\\.|[^"\\\n])*"(?=\s*:)`, key: words("true false null") })],
  [/^(css|scss|less)$/, parts({ note: slashes, name: String.raw`--?[\w-]+|[\w-]+(?=\s*:\s)`, key: String.raw`@[\w-]+|!important`, tag: String.raw`[.#&][\w-]+(?=[^;{}]*\{)` })],
  [/^(html?|xml|svg)$/, parts({ note: String.raw`<!--[\s\S]*?(?:-->|$)`, name: String.raw`[\w:-]+(?==)`, tag: String.raw`(?<=<\/?)[\w:-]+`, key: String.raw`<!doctype[^>]*>` })],
  [/^(py|python|rb|ruby)$/, parts({ note: "#.*", text: String.raw`"""[\s\S]*?(?:"""|$)|${strings}`, key: words("and as assert async await begin break class continue def do elif else end except False finally for from global if import in is lambda module nil None nonlocal not or pass raise require rescue return self True try unless until while with yield") })],
  [/^(sh|bash|zsh|shell|powershell|ps1|console)$/, parts({ note: String.raw`(?<=^|\s)#.*`, name: String.raw`(?<=\s)--?[\w-]+|\$\{?\w+\}?`, key: words("case do done echo else esac export fi for function if in return then while cd npm npx pnpm yarn git node sudo") })],
  [/^(ya?ml|toml|ini|env|conf)$/, parts({ note: String.raw`(?<=^|\s)[#;].*`, name: String.raw`(?<=^\s*(?:- )?)[\w.-]+(?=\s*[:=])|^\[.*\]`, key: words("true false null yes no") }), "m"],
  [/^sql$/, parts({ type: "", note: String.raw`--.*|\/\*[\s\S]*?(?:\*\/|$)`, key: words("select from where and or not null insert into values update set delete create table alter drop index join left right inner outer on as group by order limit having distinct union primary key references default true false begin commit") }), "i"],
  [/^(text|txt|plain|plaintext|log|diff|md|markdown)?$/, ""],
  // C, C#, Go, Rust, Java, Kotlin, Swift, PHP and whatever else looks like them
  [/./, parts({ note: slashes, key: words("abstract as async await bool break byte case catch char class const continue def default defer do double dyn else enum export extends false final float fn for foreach func fun go goto guard if impl implements import in int interface internal is let long loop match mod mut namespace new nil null object override package private protected pub public range return self static string struct super switch this throw trait true try type uint use using val var virtual void when where while") })],
];

const colors: Record<string, string> = {
  note: "text-muted-foreground italic",
  text: "text-emerald-700 dark:text-emerald-300",
  number: "text-amber-700 dark:text-amber-300",
  key: "text-violet-700 dark:text-violet-300",
  call: "text-sky-700 dark:text-sky-300",
  type: "text-teal-700 dark:text-teal-300",
  name: "text-sky-700 dark:text-sky-300",
  tag: "text-rose-700 dark:text-rose-300",
};

export type Ink = { text: string; kind?: string };

/** Code as lines of colored pieces. `language` is a name such as python, or a file ending such as py. */
export function colorize(code: string, language = ""): Ink[][] {
  const [, pattern, flags = ""] = kinds.find(([names]) => names.test(language.toLowerCase()))!;
  const lines: Ink[][] = [[]];
  const add = (text: string, kind?: string) =>
    text.split("\n").forEach((piece, i) => {
      if (i) lines.push([]);
      if (piece) lines.at(-1)!.push({ text: piece, kind });
    });
  let at = 0;
  if (pattern)
    for (const match of code.matchAll(new RegExp(pattern, `g${flags}`))) {
      add(code.slice(at, match.index));
      add(match[0], Object.entries(match.groups!).find(([, found]) => found !== undefined)?.[0]);
      at = match.index + match[0].length;
    }
  add(code.slice(at));
  return lines;
}

/** One line from `colorize`. */
export const InkLine = ({ line }: { line: Ink[] }) => line.map((ink, i) => (ink.kind ? <span key={i} className={colors[ink.kind]}>{ink.text}</span> : <Fragment key={i}>{ink.text}</Fragment>));
