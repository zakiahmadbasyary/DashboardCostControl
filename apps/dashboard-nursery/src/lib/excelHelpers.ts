/**
 * Shared Excel parsing and string/number normalization helpers for Nursery imports.
 */

export function parseNum(val: unknown, defaultVal = 0): number {
  if (typeof val === "number") return Number.isNaN(val) ? defaultVal : val;
  if (val === null || val === undefined) return defaultVal;

  let str = String(val).trim();
  if (!str) return defaultVal;

  str = str.replace(/[^0-9.,-]/g, "");

  if (str.includes(".") && !str.includes(",")) {
    const parts = str.split(".");
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      str = str.replace(/\./g, "");
    }
  } else if (str.includes(".") && str.includes(",")) {
    str = str.replace(/\./g, "").replace(",", ".");
  } else if (str.includes(",") && !str.includes(".")) {
    str = str.replace(",", ".");
  }

  const num = parseFloat(str);
  return Number.isNaN(num) ? defaultVal : num;
}

export function getExcelVal(row: Record<string, unknown>, possibleKeys: string[]): unknown {
  if (!row || typeof row !== "object") return undefined;

  const normalizedRowKeys: Record<string, unknown> = {};
  for (const k of Object.keys(row)) {
    const cleanKey = k.toLowerCase().replace(/[^a-z0-9]/g, "");
    normalizedRowKeys[cleanKey] = row[k];
  }

  for (const targetKey of possibleKeys) {
    const cleanTarget = targetKey.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (normalizedRowKeys[cleanTarget] !== undefined && normalizedRowKeys[cleanTarget] !== null) {
      return normalizedRowKeys[cleanTarget];
    }
  }
  return undefined;
}

export function limitStr(val: unknown, maxLen: number, defaultVal = ""): string {
  if (val === null || val === undefined) return defaultVal.substring(0, maxLen);
  const s = String(val).trim();
  const res = s || defaultVal;
  return res.substring(0, maxLen);
}

export function parseExcelDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date && !Number.isNaN(val.getTime())) return val;
  if (typeof val === "number") {
    const d = new Date(Math.round((val - (25567 + 2)) * 86400 * 1000));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof val === "string" && val.trim() !== "") {
    const d = new Date(val.trim());
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

export function parseExcelDateSerial(val: unknown): number {
  if (typeof val === "number" && !Number.isNaN(val)) {
    return Math.floor(val);
  }
  if (!val) return 0;
  const parsedNum = Number(val);
  if (!Number.isNaN(parsedNum)) {
    return Math.floor(parsedNum);
  }
  const d = new Date(String(val));
  if (!Number.isNaN(d.getTime())) {
    return Math.floor(d.getTime() / 86400000) + 25569;
  }
  return 0;
}

export async function insertInChunks<T>(
  items: T[],
  chunkSize: number,
  insertBatch: (batch: T[]) => Promise<unknown>
): Promise<void> {
  for (let i = 0; i < items.length; i += chunkSize) {
    await insertBatch(items.slice(i, i + chunkSize));
  }
}
