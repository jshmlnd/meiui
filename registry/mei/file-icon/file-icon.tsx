import { Braces, File, FileCode, FileText, Hash, Image as Picture, Settings2 } from "lucide-react";

const kinds: [RegExp, typeof File, string][] = [
  [/\.(tsx|jsx)$/i, FileCode, "#38BDF8"],
  [/\.(ts|mts|cts)$/i, FileCode, "#3B82F6"],
  [/\.(js|mjs|cjs)$/i, FileCode, "#EAB308"],
  [/\.(py|rb|go|rs|java|kt|swift|c|cc|cpp|h|cs|php|sh|ps1|lua|sql)$/i, FileCode, "#22C55E"],
  [/\.(html|vue|svelte|xml)$/i, FileCode, "#F97316"],
  [/\.(css|scss|less)$/i, Hash, "#A855F7"],
  [/\.(json|jsonc)$/i, Braces, "#EAB308"],
  [/\.(md|mdx|txt|log)$/i, FileText, "#94A3B8"],
  [/\.(png|jpe?g|gif|webp|avif|svg|ico)$/i, Picture, "#EC4899"],
  [/(^\.|\.(env|ya?ml|toml|ini|lock)$)/i, Settings2, "#94A3B8"],
];

/** The icon for a file, by its name. */
export function FileIcon({ name, className }: { name: string; className?: string }) {
  const [, Icon, color] = kinds.find(([ending]) => ending.test(name)) ?? [null, File, "#94A3B8"];
  return <Icon aria-hidden color={color} className={className} />;
}
