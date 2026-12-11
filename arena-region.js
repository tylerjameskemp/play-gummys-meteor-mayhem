'use strict';

// Regions keep a bounding box for fast checks and an outline for the actual contact.
function arenaRegion(vertices, scaleX, scaleY = scaleX) {
  const outline = vertices.map(([x, y]) => [x * scaleX, y * scaleY]);
  const xs = outline.map(([x]) => x);
  const ys = outline.map(([, y]) => y);
  const left = Math.min(...xs), top = Math.min(...ys);
  const bounds = [left, top, Math.max(...xs) - left, Math.max(...ys) - top];
  bounds.outline = outline;
  return bounds;
}
