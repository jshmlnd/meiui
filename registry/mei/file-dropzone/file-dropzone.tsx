"use client";

import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FileImage, FileText, Plus, UploadCloud, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { fileKey, formatBytes, matchesAccept } from "./file-utils";
import { cards, tint, type CardVariant } from "@/registry/mei/tint/tint";

export type FileRejection = { file: File; reason: "too-many" | "too-large" | "wrong-type" };

export type FileDropzoneProps = {
  maxFiles?: number;
  maxSize?: number;
  accept?: string;
  path?: string[];
  files?: File[];
  defaultFiles?: File[];
  onFilesChange?(files: File[]): void;
  onReject?(rejections: FileRejection[]): void;
  variant?: CardVariant;
  /** Any CSS color for the icon, the link and the edge while files are dragged over. */
  color?: string;
  className?: string;
};

function describe(rejections: FileRejection[], max: number, maxSize?: number) {
  const lines = rejections.flatMap(({ file, reason }) =>
    reason === "wrong-type" ? [`${file.name} isn't an accepted file type`] : reason === "too-large" ? [`${file.name} is over ${formatBytes(maxSize ?? 0)}`] : [],
  );
  const capped = lines.length > 3 ? [...lines.slice(0, 3), `+${lines.length - 3} more`] : lines;
  // too-many first so the cap can never hide it
  return rejections.some((r) => r.reason === "too-many") ? [`Only ${max} files allowed`, ...capped] : capped;
}

export function FileDropzone({
  maxFiles = 5,
  maxSize,
  accept,
  path = ["main", "projects", "design"],
  files: controlled,
  defaultFiles = [],
  onFilesChange,
  onReject,
  variant = "card",
  color,
  className,
}: FileDropzoneProps) {
  const reduce = useReducedMotion();
  const [internal, setInternal] = useState<File[]>(defaultFiles);
  const files = controlled ?? internal;
  const [messages, setMessages] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const t = { duration: reduce ? 0 : 0.2 };

  const commit = (next: File[]) => {
    if (controlled === undefined) setInternal(next);
    onFilesChange?.(next);
  };

  const add = (incoming: File[]) => {
    const next = [...files];
    const seen = new Set(next.map(fileKey));
    const rejections: FileRejection[] = [];
    for (const file of incoming) {
      const key = fileKey(file);
      if (seen.has(key)) continue;
      seen.add(key); // a repeat later in this batch is a silent duplicate, even if this one is rejected
      const reason: FileRejection["reason"] | null = !matchesAccept(file, accept)
        ? "wrong-type"
        : maxSize !== undefined && file.size > maxSize
          ? "too-large"
          : next.length >= maxFiles
            ? "too-many"
            : null;
      if (reason) rejections.push({ file, reason });
      else {
        next.push(file);
      }
    }
    setMessages(describe(rejections, maxFiles, maxSize));
    if (rejections.length) onReject?.(rejections);
    if (next.length !== files.length) commit(next);
  };

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    add(Array.from(e.target.files ?? []));
    e.target.value = ""; // so picking the same file again still fires change
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    depth.current = 0;
    setDragging(false);
    add(Array.from(e.dataTransfer.files));
  };

  const open = () => input.current?.click();

  return (
    <div
      role="group"
      aria-label="File dropzone"
      data-dragging={dragging ? "" : undefined}
      onDragEnter={(e) => {
        e.preventDefault();
        depth.current++;
        setDragging(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setDragging(false);
      }}
      onDrop={onDrop}
      style={tint(color)}
      className={cn("group relative flex h-72 w-72 flex-col rounded-[2rem] p-3 text-card-foreground", cards[variant], className)}
    >
      <div
        className={cn(
          "relative flex min-h-0 flex-1 flex-col rounded-[1.5rem] border-2 border-dashed p-5 transition-colors motion-reduce:transition-none",
          dragging ? "border-primary bg-[color-mix(in_oklab,var(--primary)_10%,transparent)]" : "border-border",
        )}
      >
        <input ref={input} type="file" multiple accept={accept} onChange={onChange} className="hidden" tabIndex={-1} aria-hidden="true" />
        <AnimatePresence mode="wait" initial={false}>
          {files.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={t}
              className="flex min-h-0 flex-1 flex-col items-center justify-center text-center"
            >
              <UploadCloud className="mb-3 size-8 text-(color:--tint,var(--muted-foreground))" aria-hidden="true" />
              <p className="font-medium">Drag &amp; drop files</p>
              <p className="text-muted-foreground">
                or{" "}
                <button type="button" onClick={open} className="font-semibold text-(color:--tint,var(--foreground)) underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  browse
                </button>
              </p>
              <div className="my-5 h-px w-full bg-border" />
              <p className="text-xs text-muted-foreground">Upload to</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {path.map((seg, i) => (
                  <span key={`${i}:${seg}`}>
                    {i > 0 && " / "}
                    {i === path.length - 1 ? <span className="font-semibold text-foreground">{seg}</span> : seg}
                  </span>
                ))}
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="selected"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={t}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="mb-3 flex items-baseline justify-between">
                <h3 className="font-semibold">Selected files</h3>
                <span className="text-sm text-muted-foreground">
                  {files.length} / {maxFiles}
                </span>
              </div>
              <ul className="relative flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
                <AnimatePresence initial={false} mode="popLayout">
                  {files.map((file) => {
                    const Icon = file.type.startsWith("image/") ? FileImage : FileText;
                    return (
                      <motion.li
                        key={fileKey(file)}
                        layout={!reduce}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={t}
                        className="flex shrink-0 items-center gap-3 rounded-xl bg-muted px-3 py-1.5"
                      >
                        <Icon className="size-5 shrink-0 text-(color:--tint,var(--muted-foreground))" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{file.name}</p>
                          <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${file.name}`}
                          onClick={() => commit(files.filter((f) => f !== file))}
                          className="rounded-md p-1 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <X className="size-4" aria-hidden="true" />
                        </button>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
              <button
                type="button"
                onClick={open}
                disabled={files.length >= maxFiles}
                className="mt-3 flex h-10 items-center justify-center gap-2 rounded-full bg-muted text-sm font-medium outline-none transition-colors motion-reduce:transition-none hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
              >
                <Plus className="size-4" aria-hidden="true" /> Add files
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        {messages.length > 0 && (
          <div role="alert" className="mt-2 space-y-0.5 text-center text-xs text-destructive">
            {messages.map((m, i) => (
              <p key={`${i}:${m}`}>{m}</p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
