export interface FontLoadResult {
  status: "verified" | "fallback" | "error";
  source: "google" | "jsdelivr" | "none";
}

export async function loadFont(
  name: string,
  weights: number[],
  pangrams: string[],
  timeoutMs = 8000
): Promise<FontLoadResult> {
  const family = name.replace(/ /g, "+");
  const url = `https://fonts.googleapis.com/css2?family=${family}:wght@${weights.join(";")}&display=swap`;
  const fallbackUrl = `https://cdn.jsdelivr.net/fontsource/fonts/${name
    .toLowerCase()
    .replace(/\s+/g, "-")}@latest/latin-400-normal.css`;

  const tryLoad = async (href: string): Promise<boolean> => {
    return new Promise<boolean>((resolve) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      const timer = setTimeout(() => {
        link.remove();
        resolve(false);
      }, timeoutMs);
      link.onload = () => {
        clearTimeout(timer);
        resolve(true);
      };
      link.onerror = () => {
        clearTimeout(timer);
        link.remove();
        resolve(false);
      };
      document.head.appendChild(link);
    });
  };

  const okPrimary = await tryLoad(url);
  if (okPrimary) {
    await document.fonts.ready;
    try {
      await Promise.all(weights.map((w) => document.fonts.load(`${w} 1em "${name}"`, pangrams[0])));
    } catch {
      return { status: "fallback", source: "google" };
    }
    return { status: "verified", source: "google" };
  }

  const okFallback = await tryLoad(fallbackUrl);
  if (okFallback) return { status: "verified", source: "jsdelivr" };
  return { status: "error", source: "none" };
}