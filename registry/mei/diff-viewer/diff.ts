export type Change = { id: number; old: string[]; now: string[] };
/** A piece of the two texts: lines that stayed the same, or a change. */
export type Piece = { same: string[] } | Change;

/** What changed between two texts, line by line. */
// shortcut: it compares every line with every other, so use a real diff library for files with thousands of changed lines
export function diffLines(before: string, after: string): Piece[] {
  const a = before.split("\n");
  const b = after.split("\n");
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  const [x, y] = [a.slice(head, a.length - tail), b.slice(head, b.length - tail)];
  // the longest run of lines both have, from each place on
  const run = Array.from({ length: x.length + 1 }, () => new Uint32Array(y.length + 1));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) run[i][j] = x[i] === y[j] ? run[i + 1][j + 1] + 1 : Math.max(run[i + 1][j], run[i][j + 1]);

  const pieces: Piece[] = [];
  let id = 0;
  const same = (lines: string[]) => {
    if (!lines.length) return;
    const last = pieces.at(-1);
    if (last && "same" in last) last.same.push(...lines);
    else pieces.push({ same: [...lines] });
  };
  const change = () => {
    const last = pieces.at(-1);
    if (last && "id" in last) return last;
    const next = { id: id++, old: [], now: [] } as Change;
    pieces.push(next);
    return next;
  };
  same(a.slice(0, head));
  for (let i = 0, j = 0; i < x.length || j < y.length; ) {
    if (i < x.length && j < y.length && x[i] === y[j]) {
      same([x[i++]]);
      j++;
    } else if (j >= y.length || (i < x.length && run[i + 1][j] >= run[i][j + 1])) change().old.push(x[i++]);
    else change().now.push(y[j++]);
  }
  same(a.slice(a.length - tail));
  return pieces;
}

/** Where two versions of a line differ: from the first letter that does to the last. */
export function changedPart(one: string, two: string): [number, number] | undefined {
  const most = Math.min(one.length, two.length);
  let from = 0;
  while (from < most && one[from] === two[from]) from++;
  let end = 0;
  while (end < most - from && one[one.length - 1 - end] === two[two.length - 1 - end]) end++;
  // hardly anything in common: marking all of it says nothing
  return from + end < Math.max(one.length, two.length) * 0.3 ? undefined : [from, one.length - end];
}
