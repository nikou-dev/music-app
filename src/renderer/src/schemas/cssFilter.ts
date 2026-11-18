import { boundedNumber } from "@/utils/schema";
import { z } from "zod";

const CSSFilterSchema = z.object({
  blur: boundedNumber({ name: "Blur", min: 0, max: 256 }),
  brightness: boundedNumber({ name: "Brightness", min: 0, max: 200 }),
  contrast: boundedNumber({ name: "Contrast", min: 0, max: 200 }),
  saturation: boundedNumber({ name: "Saturation", min: 0, max: 200 }),
  opacity: boundedNumber({ name: "Opacity", min: 0, max: 100 }),
});

export type CSSFilter = z.infer<typeof CSSFilterSchema>;

export const DEFAULT_CSS_FILTER: CSSFilter = {
  blur: 40,
  brightness: 100,
  contrast: 100,
  saturation: 100,
  opacity: 100,
};

export default CSSFilterSchema;
