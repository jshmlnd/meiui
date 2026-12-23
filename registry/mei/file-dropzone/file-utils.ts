export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }
  return `${value.toFixed(1).replace(/\.0$/, "")} ${units[i]}`;
}

export function matchesAccept(file: File, accept?: string): boolean {
  const tokens = accept?.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean);
  if (!tokens?.length) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return tokens.some((t) =>
    t.startsWith(".") ? name.endsWith(t) : t.endsWith("/*") ? type.startsWith(t.slice(0, -1)) : type === t,
  );
}

export function fileKey(file: File): string {
  return `${file.name}:${file.size}:${file.lastModified}`;
}
