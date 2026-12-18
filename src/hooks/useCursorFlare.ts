import { useEffect, useRef, useState } from 'react';

interface FlareCoordinates {
  x: number;
  y: number;
}

export interface UseCursorFlareReturn {
  primaryRef: React.RefObject<HTMLDivElement | null>;
  trailRef: React.RefObject<HTMLDivElement | null>;
  isActive: boolean;
  isTouchMode: boolean;
  prefersReducedMotion: boolean;
}

/**
 * MIOS-inspired smooth radial cursor flare hook.
 * Uses requestAnimationFrame interpolation with automatic idle sleep,
 * pointer-events-free GPU transforms, touch detection, and reduced-motion support.
 */
export function useCursorFlare(): UseCursorFlareReturn {
  const primaryRef = useRef<HTMLDivElement | null>(null);
  const trailRef = useRef<HTMLDivElement | null>(null);

  const [isActive, setIsActive] = useState(false);
  const [isTouchMode, setIsTouchMode] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarsePointerQuery = window.matchMedia('(hover: none), (pointer: coarse)');

    const syncEnvironment = () => {
      setPrefersReducedMotion(motionQuery.matches);
      setIsTouchMode(coarsePointerQuery.matches);
    };

    syncEnvironment();
    motionQuery.addEventListener('change', syncEnvironment);
    coarsePointerQuery.addEventListener('change', syncEnvironment);

    return () => {
      motionQuery.removeEventListener('change', syncEnvironment);
      coarsePointerQuery.removeEventListener('change', syncEnvironment);
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion || isTouchMode) {
      return;
    }

    const initialX = window.innerWidth * 0.5;
    const initialY = window.innerHeight * 0.35;

    const target: FlareCoordinates = { x: initialX, y: initialY };
    const primaryPos: FlareCoordinates = { x: initialX, y: initialY };
    const trailPos: FlareCoordinates = { x: initialX, y: initialY };

    let rafId: number | null = null;
    let settled = true;

    const applyTransforms = () => {
      if (primaryRef.current) {
        primaryRef.current.style.transform = `translate3d(${primaryPos.x}px, ${primaryPos.y}px, 0)`;
      }
      if (trailRef.current) {
        trailRef.current.style.transform = `translate3d(${trailPos.x}px, ${trailPos.y}px, 0)`;
      }
    };

    const tick = () => {
      primaryPos.x += (target.x - primaryPos.x) * 0.18;
      primaryPos.y += (target.y - primaryPos.y) * 0.18;

      trailPos.x += (target.x - trailPos.x) * 0.075;
      trailPos.y += (target.y - trailPos.y) * 0.075;

      applyTransforms();

      const primaryDist =
        Math.abs(target.x - primaryPos.x) + Math.abs(target.y - primaryPos.y);
      const trailDist =
        Math.abs(target.x - trailPos.x) + Math.abs(target.y - trailPos.y);

      if (primaryDist < 0.2 && trailDist < 0.2) {
        settled = true;
        rafId = null;
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (settled) {
        settled = false;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        setIsTouchMode(true);
        return;
      }
      target.x = event.clientX;
      target.y = event.clientY;
      setIsActive(true);
      startLoop();
    };

    const handlePointerLeave = () => {
      setIsActive(false);
    };

    const handleTouchStart = () => {
      setIsTouchMode(true);
      setIsActive(false);
    };

    applyTransforms();
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('touchstart', handleTouchStart, { passive: true });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('touchstart', handleTouchStart);
    };
  }, [prefersReducedMotion, isTouchMode]);

  return {
    primaryRef,
    trailRef,
    isActive,
    isTouchMode,
    prefersReducedMotion,
  };
}
