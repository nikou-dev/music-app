import {
  FragmentShader,
  GetShaderUniforms,
  VertexShader,
} from "@/shaders/animatedBg";

import loadAndProcessImage from "@/components/main/helpers/loadAndProcessImage";

import { DEFAULT_CSS_FILTER, type CSSFilter } from "@/schemas/cssFilter";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface AnimatedBackgroundProps {
  imageSrc: string | null;
  filter?: CSSFilter;
}

export function AnimatedBackground({
  imageSrc,
  filter = DEFAULT_CSS_FILTER,
}: AnimatedBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const uniformsRef = useRef<ReturnType<typeof GetShaderUniforms> | null>(null);

  const texturesRef = useRef<Set<THREE.Texture>>(new Set());

  // Initialize Three.js.
  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const scene = new THREE.Scene();

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "low-power",
    });

    renderer.setPixelRatio(window.devicePixelRatio);

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);

    camera.position.z = 1;

    const geometry = new THREE.PlaneGeometry(2, 2);
    const uniforms = GetShaderUniforms();

    uniformsRef.current = uniforms;

    const material = new THREE.ShaderMaterial({
      vertexShader: VertexShader,
      fragmentShader: FragmentShader,
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(geometry, material);

    scene.add(mesh);

    const updateDimensions = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const pixelRatio = window.devicePixelRatio;

      renderer.setSize(width, height);

      const scaledWidth = width * pixelRatio;
      const scaledHeight = height * pixelRatio;

      const largestAxis = Math.max(scaledWidth, scaledHeight);
      const isLandscape = scaledWidth > scaledHeight;

      uniforms.BackgroundCircleOrigin.value.set(
        scaledWidth / 2,
        scaledHeight / 2,
      );

      uniforms.BackgroundCircleRadius.value = largestAxis * 1.5;

      uniforms.CenterCircleOrigin.value.set(scaledWidth / 2, scaledHeight / 2);

      uniforms.CenterCircleRadius.value =
        largestAxis * (isLandscape ? 1 : 0.75);

      uniforms.LeftCircleOrigin.value.set(0, scaledHeight);

      uniforms.LeftCircleRadius.value = largestAxis * 0.75;

      uniforms.RightCircleOrigin.value.set(scaledWidth, 0);

      uniforms.RightCircleRadius.value =
        largestAxis * (isLandscape ? 0.65 : 0.5);

      // Render after the mesh has been added.
      renderer.render(scene, camera);
    };

    updateDimensions();

    window.addEventListener("resize", updateDimensions);

    let animationFrame = 0;

    const animate = () => {
      uniforms.Time.value = performance.now() / 3500;

      renderer.render(scene, camera);

      animationFrame = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrame);

      window.removeEventListener("resize", updateDimensions);

      texturesRef.current.forEach((texture) => {
        texture.dispose();
      });

      texturesRef.current.clear();

      renderer.dispose();
      geometry.dispose();
      material.dispose();

      uniformsRef.current = null;
    };
  }, []);

  // Load artwork and transition between tracks.
  useEffect(() => {
    const uniforms = uniformsRef.current;

    if (!imageSrc || !uniforms) return;

    let cancelled = false;
    let animationFrame = 0;

    const loadImage = async () => {
      const newTexture = await loadAndProcessImage(imageSrc, filter);

      if (!newTexture) return;

      if (cancelled) {
        newTexture.dispose();
        return;
      }

      texturesRef.current.add(newTexture);

      const previousTexture = uniforms.BlurredCoverArt.value;

      uniforms.PreviousBlurredCoverArt.value = previousTexture;
      uniforms.BlurredCoverArt.value = newTexture;

      uniforms.TextureFade.value = 0;

      const startTime = performance.now();
      const duration = 1200;

      const fade = () => {
        if (cancelled || !uniformsRef.current) return;

        const elapsed = performance.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Smooth ease-in-out.
        const eased = progress * progress * (3 - 2 * progress);

        uniforms.TextureFade.value = eased;

        if (progress < 1) {
          animationFrame = requestAnimationFrame(fade);
          return;
        }

        if (
          previousTexture instanceof THREE.Texture &&
          previousTexture !== newTexture &&
          texturesRef.current.has(previousTexture)
        ) {
          previousTexture.dispose();
          texturesRef.current.delete(previousTexture);
        }

        uniforms.PreviousBlurredCoverArt.value = newTexture;
      };

      fade();
    };

    void loadImage();

    return () => {
      cancelled = true;
      cancelAnimationFrame(animationFrame);
    };
  }, [
    imageSrc,
    filter.blur,
    filter.brightness,
    filter.contrast,
    filter.saturation,
    filter.opacity,
  ]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 size-full"
      style={{
        opacity: filter.opacity / 100,
      }}
      aria-hidden="true"
    />
  );
}
