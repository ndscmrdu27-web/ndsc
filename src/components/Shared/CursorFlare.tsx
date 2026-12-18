import { useCursorFlare } from '../../hooks/useCursorFlare';
import './CursorFlare.css';

export function CursorFlare() {
  const { primaryRef, trailRef, isActive, isTouchMode, prefersReducedMotion } =
    useCursorFlare();

  const showDynamicFlares = !isTouchMode && !prefersReducedMotion;

  return (
    <div className="ndsc-flare-layer" aria-hidden="true">
      {/* Subtle ambient ID-card specular highlight (fallback for touch & reduced motion) */}
      <div
        className={`ndsc-flare-ambient ${
          showDynamicFlares ? 'ndsc-flare-ambient--touch-only' : ''
        }`}
      />

      {showDynamicFlares && (
        <>
          <div
            ref={trailRef}
            className={`ndsc-flare-orb ndsc-flare-orb--trail ${
              isActive ? 'ndsc-flare-orb--active' : ''
            }`}
          />
          <div
            ref={primaryRef}
            className={`ndsc-flare-orb ndsc-flare-orb--primary ${
              isActive ? 'ndsc-flare-orb--active' : ''
            }`}
          />
        </>
      )}
    </div>
  );
}
