import serializeFilters from "@/utils/dom/serializeFilters";
import type { CSSFilter } from "@/schemas/cssFilter";

import * as THREE from "three";

async function loadAndProcessImage(
  url: string | null,
  filter: CSSFilter,
): Promise<THREE.Texture | null> {
  try {
    if (!url) return null;

    const image = new Image();

    image.crossOrigin = "anonymous";
    image.src = url;

    await image.decode();

    const originalSize = Math.min(image.width, image.height);

    const blurExtent = Math.ceil(filter.blur * 3);
    const padding = Math.ceil(blurExtent * 1.5);
    const expandedSize = originalSize + padding;

    const circleCanvas = new OffscreenCanvas(originalSize, originalSize);

    const ctx = circleCanvas.getContext("2d");

    if (!ctx) {
      throw new Error("Failed to create image canvas context.");
    }

    ctx.beginPath();
    ctx.arc(
      originalSize / 2,
      originalSize / 2,
      originalSize / 2,
      0,
      Math.PI * 2,
    );
    ctx.closePath();
    ctx.clip();

    ctx.drawImage(
      image,
      (image.width - originalSize) / 2,
      (image.height - originalSize) / 2,
      originalSize,
      originalSize,
      0,
      0,
      originalSize,
      originalSize,
    );

    const blurredCanvas = new OffscreenCanvas(expandedSize, expandedSize);

    const blurredCtx = blurredCanvas.getContext("2d");

    if (!blurredCtx) {
      throw new Error("Failed to create blurred canvas context.");
    }

    blurredCtx.filter = serializeFilters(filter, {
      skipOpacity: true,
    });

    blurredCtx.drawImage(circleCanvas, padding / 2, padding / 2);

    const texture = new THREE.CanvasTexture(blurredCanvas);

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;

    return texture;
  } catch (error) {
    console.error("Failed to process album artwork:", error);
    return null;
  }
}

export default loadAndProcessImage;
