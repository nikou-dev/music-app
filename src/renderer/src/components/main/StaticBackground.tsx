import serializeFilters from "@/utils/dom/serializeFilters";
import { DEFAULT_CSS_FILTER, type CSSFilter } from "@/schemas/cssFilter";

interface StaticBackgroundProps {
  imageSrc: string | null;
  filter?: CSSFilter;
}

const StaticBackground = ({
  imageSrc,
  filter = DEFAULT_CSS_FILTER,
}: StaticBackgroundProps) => {
  if (!imageSrc) return null;

  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      <div
        className="absolute inset-[-10%] bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url("${imageSrc}")`,
          filter: serializeFilters(filter, { skipOpacity: true }),
          opacity: filter.opacity / 100,
        }}
      />

      <div className="absolute inset-0 bg-black/30" />
    </div>
  );
};

export default StaticBackground;
