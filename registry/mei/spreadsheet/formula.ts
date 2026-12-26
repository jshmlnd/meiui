/** What is typed into the cells, such as { A1: "Rent", B1: "=SUM(B2:B4)" }. */
export type Cells = Record<string, string>;
export type CellValue = string | number;

export const columnName = (column: number): string => (column >= 26 ? columnName(Math.floor(column / 26) - 1) : "") + String.fromCharCode(65 + (column % 26));
export const refOf = (column: number, row: number) => `${columnName(column)}${row + 1}`;
export const placeOf = (ref: string) => {
  const [, letters, digits] = ref.toUpperCase().match(/^\$?([A-Z]+)\$?(\d+)$/)!;
  return { column: [...letters].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1, row: Number(digits) - 1 };
};

class Wrong extends Error {}
const TOKEN = /\s*(\d+(?:\.\d+)?|\.\d+|"[^"]*"|\$?[A-Za-z]{1,2}\$?\d+(?::\$?[A-Za-z]{1,2}\$?\d+)?|[A-Za-z]+(?=\s*\()|<>|<=|>=|[-+*/^%(),;=<>&])/y;
const BIG = 5000; // cells in one range

const functions: Record<string, (args: (CellValue | CellValue[])[]) => CellValue> = {
  SUM: (args) => numbers(args).reduce((a, b) => a + b, 0),
  AVERAGE: (args) => { const all = numbers(args); if (!all.length) throw new Wrong("#DIV/0!"); return all.reduce((a, b) => a + b, 0) / all.length; },
  MIN: (args) => Math.min(...numbers(args), ...(numbers(args).length ? [] : [0])),
  MAX: (args) => Math.max(...numbers(args), ...(numbers(args).length ? [] : [0])),
  COUNT: (args) => numbers(args).length,
  ROUND: ([value, places = 0]) => { const by = 10 ** toNumber(places); return Math.round((toNumber(value) + Number.EPSILON) * by) / by; },
  ABS: ([value]) => Math.abs(toNumber(value)),
  IF: ([test, yes = 1, no = 0]) => single(toNumber(test) ? yes : no),
};
const numbers = (args: (CellValue | CellValue[])[]) => args.flat().filter((one): one is number => typeof one === "number");
const single = (value: CellValue | CellValue[] | undefined): CellValue => {
  if (value === undefined || Array.isArray(value)) throw new Wrong("#ERROR");
  return value;
};
const toNumber = (value: CellValue | CellValue[] | undefined) => {
  const one = single(value);
  if (one === "") return 0;
  if (typeof one !== "number") throw new Wrong("#VALUE!");
  return one;
};

/** Works out every cell that is asked for, each one once. Wrong formulas give a word such as #ERROR, and circles #LOOP. */
export function calculator(cells: Cells) {
  const done = new Map<string, CellValue>();
  const open = new Set<string>();
  const read = (ref: string): CellValue => {
    const key = ref.replaceAll("$", "").toUpperCase();
    if (done.has(key)) return done.get(key)!;
    if (open.has(key)) throw new Wrong("#LOOP");
    const text = (cells[key] ?? "").trim();
    let value: CellValue;
    if (!text.startsWith("=")) value = text !== "" && Number.isFinite(Number(text)) ? Number(text) : text;
    else {
      open.add(key);
      try {
        value = solve(text.slice(1));
        if (typeof value === "number" && !Number.isFinite(value)) throw new Wrong("#DIV/0!");
      } catch (reason) {
        value = reason instanceof Wrong ? reason.message : "#ERROR";
      }
      open.delete(key);
    }
    done.set(key, value);
    return value;
  };
  // a mistake in one cell shows in every cell that uses it
  const known = (ref: string) => {
    const value = read(ref);
    if (typeof value === "string" && /^#(ERROR|LOOP|VALUE!|DIV\/0!)$/.test(value)) throw new Wrong(value);
    return value;
  };

  function solve(formula: string): CellValue {
    const tokens: string[] = [];
    TOKEN.lastIndex = 0;
    for (let at = 0; at < formula.trimEnd().length; at = TOKEN.lastIndex) {
      TOKEN.lastIndex = at;
      const found = TOKEN.exec(formula);
      if (!found) throw new Wrong("#ERROR");
      tokens.push(found[1]);
    }
    let at = 0;
    const take = (...wanted: string[]) => (wanted.includes(tokens[at]) ? tokens[at++] : undefined);
    const compare = (): CellValue | CellValue[] => {
      let left = join();
      for (let sign; (sign = take("=", "<>", "<", ">", "<=", ">=")); ) {
        const [a, b] = [single(left), single(join())];
        left = Number({ "=": a === b, "<>": a !== b, "<": a < b, ">": a > b, "<=": a <= b, ">=": a >= b }[sign]);
      }
      return left;
    };
    const join = (): CellValue | CellValue[] => {
      let left = add();
      while (take("&")) left = `${single(left)}${single(add())}`;
      return left;
    };
    const add = (): CellValue | CellValue[] => {
      let left = times();
      for (let sign; (sign = take("+", "-")); ) { const right = toNumber(times()); left = toNumber(left) + (sign === "+" ? right : -right); }
      return left;
    };
    const times = (): CellValue | CellValue[] => {
      let left = power();
      for (let by; (by = take("*", "/")); ) { const right = toNumber(power()); left = by === "*" ? toNumber(left) * right : toNumber(left) / right; }
      return left;
    };
    // as in other sheets, -2^2 is 4
    const power = (): CellValue | CellValue[] => {
      let left = sign();
      while (take("^")) left = toNumber(left) ** toNumber(sign());
      return left;
    };
    const sign = (): CellValue | CellValue[] => {
      if (take("-")) return -toNumber(sign());
      if (take("+")) return toNumber(sign());
      let value = atom();
      while (take("%")) value = toNumber(value) / 100;
      return value;
    };
    const atom = (): CellValue | CellValue[] => {
      const token = tokens[at++];
      if (token === undefined) throw new Wrong("#ERROR");
      if (token === "(") { const inside = compare(); if (!take(")")) throw new Wrong("#ERROR"); return inside; }
      if (/^[\d.]/.test(token)) return Number(token);
      if (token.startsWith('"')) return token.slice(1, -1);
      if (token.includes(":")) {
        const [a, b] = token.split(":").map(placeOf);
        const [left, right, top, bottom] = [Math.min(a.column, b.column), Math.max(a.column, b.column), Math.min(a.row, b.row), Math.max(a.row, b.row)];
        if ((right - left + 1) * (bottom - top + 1) > BIG) throw new Wrong("#ERROR");
        return Array.from({ length: bottom - top + 1 }, (_, row) => Array.from({ length: right - left + 1 }, (__, column) => known(refOf(left + column, top + row)))).flat();
      }
      if (/\d$/.test(token)) return known(token);
      const run = functions[token.toUpperCase()];
      if (!run || !take("(")) throw new Wrong("#ERROR");
      const args: (CellValue | CellValue[])[] = [];
      if (!take(")")) {
        do args.push(compare()); while (take(",", ";"));
        if (!take(")")) throw new Wrong("#ERROR");
      }
      return run(args);
    };
    const value = single(compare());
    if (at < tokens.length) throw new Wrong("#ERROR");
    return value;
  }
  return read;
}

/** A formula as it reads after it was copied some cells further. Parts with a $ stay. */
export const shiftFormula = (text: string, columns: number, rows: number) =>
  !text.startsWith("=") ? text : text.split(/("[^"]*")/).map((part, i) => (i % 2 ? part : part.replace(/(\$?)\b([A-Za-z]{1,2})(\$?)(\d+)\b(?!\s*\()/g, (all, fixedColumn: string, letters: string, fixedRow: string, digits: string) => {
    const { column, row } = placeOf(letters + digits);
    const [c, r] = [fixedColumn ? column : column + columns, fixedRow ? row : row + rows];
    return c < 0 || r < 0 ? "#REF" : `${fixedColumn}${columnName(c)}${fixedRow}${r + 1}`;
  }))).join("");
