export type LaunchCoords = { left: number; top: number };

export const REVIEW_LAUNCH_MARGIN_PX = 14;
export const REVIEW_LAUNCH_DRAG_THRESHOLD_PX = 8;
const STORAGE_PREFIX = 'frontend-ai-review-kit.launch-position';

export function reviewLaunchStorageKey(origin: string, pathname: string): string {
  return `${STORAGE_PREFIX}:${origin}:${pathname}`;
}

/** Keep the launch pill fully inside the viewport (optionally the visual viewport on PWA). */
export function clampLaunchPosition(
  left: number,
  top: number,
  width: number,
  height: number,
  viewportWidth: number,
  viewportHeight: number,
  margin = REVIEW_LAUNCH_MARGIN_PX,
  viewportOffsetLeft = 0,
  viewportOffsetTop = 0,
): LaunchCoords {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const minLeft = viewportOffsetLeft + margin;
  const minTop = viewportOffsetTop + margin;
  const maxLeft = viewportOffsetLeft + viewportWidth - safeW - margin;
  const maxTop = viewportOffsetTop + viewportHeight - safeH - margin;
  return {
    left: Math.min(Math.max(minLeft, left), Math.max(minLeft, maxLeft)),
    top: Math.min(Math.max(minTop, top), Math.max(minTop, maxTop)),
  };
}

/** Default bottom-right placement (matches CSS before drag). */
export function defaultLaunchPosition(
  width: number,
  height: number,
  viewportWidth: number,
  viewportHeight: number,
  margin = REVIEW_LAUNCH_MARGIN_PX,
  viewportOffsetLeft = 0,
  viewportOffsetTop = 0,
): LaunchCoords {
  return clampLaunchPosition(
    viewportOffsetLeft + viewportWidth - width - margin,
    viewportOffsetTop + viewportHeight - height - margin,
    width,
    height,
    viewportWidth,
    viewportHeight,
    margin,
    viewportOffsetLeft,
    viewportOffsetTop,
  );
}

export function parseLaunchPosition(raw: string | null): LaunchCoords | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as { left?: unknown; top?: unknown };
    if (typeof data?.left !== 'number' || typeof data?.top !== 'number') return null;
    if (!Number.isFinite(data.left) || !Number.isFinite(data.top)) return null;
    return { left: data.left, top: data.top };
  } catch {
    return null;
  }
}