const HEX_COLOR_REGEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

export type TonePalette = Record<string, string>;

export const DEFAULT_TONE_PALETTE: TonePalette = {
  red: "#ef4444",
  blue: "#3b82f6",
  purple: "#8b5cf6",
  green: "#10b981",
  yellow: "#facc15",
  orange: "#f97316",
  pink: "#ec4899",
  cyan: "#06b6d4",
};

export const FALLBACK_TONE_COLOR = "#94a3b8";

export function normalizeColorKey(value?: string) {
  return value?.trim().toLowerCase() ?? "";
}

export function isHexColor(value?: string) {
  if (!value) return false;
  return HEX_COLOR_REGEX.test(value.trim());
}

export function buildTonePalette(
  colors: { slug: string; name: string; hex: string }[],
  overrides?: TonePalette,
) {
  const base: TonePalette = { ...DEFAULT_TONE_PALETTE };
  for (const [key, value] of Object.entries(overrides ?? {})) {
    const normalized = normalizeColorKey(key);
    if (normalized && isHexColor(value)) {
      base[normalized] = value;
    }
  }

  for (const color of colors) {
    if (!isHexColor(color.hex)) continue;
    const slugKey = normalizeColorKey(color.slug);
    const nameKey = normalizeColorKey(color.name);
    if (slugKey) base[slugKey] = color.hex;
    if (nameKey) base[nameKey] = color.hex;
  }

  return base;
}

export function resolvePaletteColor(
  candidate?: string | null,
  palette?: TonePalette,
) {
  if (!candidate) return undefined;
  if (isHexColor(candidate)) {
    return candidate.trim();
  }
  const key = normalizeColorKey(candidate);
  if (!key) return undefined;
  const lookup = palette ?? DEFAULT_TONE_PALETTE;
  return lookup[key] ?? undefined;
}
