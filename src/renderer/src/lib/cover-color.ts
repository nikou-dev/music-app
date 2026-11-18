import { FastAverageColor } from "fast-average-color";

const fac = new FastAverageColor();

export async function getCoverColor(imageUrl: string): Promise<string> {
  try {
    const color = await fac.getColorAsync(imageUrl, {
      algorithm: "dominant",
      mode: "speed",
      crossOrigin: "anonymous",
    });

    const [r, g, b] = color.value;

    // Darken the extracted color
    const factor = 0.45;

    return `rgb(${Math.round(r * factor)}, ${Math.round(g * factor)}, ${Math.round(b * factor)})`;
  } catch (error) {
    console.error("Failed to extract album color:", error);
    return "#241112";
  }
}
