import type { CSSFilter } from "@/schemas/cssFilter";

interface SerializeFilterOptions {
  skipOpacity?: boolean;
}

export default function serializeFilters(
  filter: CSSFilter,
  options: SerializeFilterOptions = {},
): string {
  const filters = [
    `blur(${filter.blur}px)`,
    `brightness(${filter.brightness}%)`,
    `contrast(${filter.contrast}%)`,
    `saturate(${filter.saturation}%)`,
  ];

  if (!options.skipOpacity) {
    filters.push(`opacity(${filter.opacity}%)`);
  }

  return filters.join(" ");
}
