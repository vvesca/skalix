import LZString from "lz-string";

export function encodeState(obj: unknown): string {
  const json = JSON.stringify(obj);
  return LZString.compressToEncodedURIComponent(json);
}

export function decodeState(hash: string): unknown | null {
  try {
    const json = LZString.decompressFromEncodedURIComponent(hash);
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
}