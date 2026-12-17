import { ArrowElement, DrawElement, Point, Connection } from "../../types";
import { resolveAnchor } from "../../utils/anchors";
import { createStableRouter } from "../../utils/orthogonalRouter";

// One hysteresis cache for all connectors: plain points only, so it can
// never leak into undo, persistence, or collaboration.
const stableRouter = createStableRouter();

export const renderArrow = (
    ctx: CanvasRenderingContext2D,
    element: ArrowElement,
    connections: Connection[],
    elements: DrawElement[],
) => {
    const { startPoint, endPoint, style, startSide, endSide, connectionId } = element;
    const strokeWidth = style.strokeWidth || 2;
    const color = style.strokeColor || "#000000";
    const arrowSize = Math.max(8, strokeWidth * 2);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = strokeWidth;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    const conn = connections.find(c => c.id === connectionId);
    const startElement = elements.find(el => el.id === conn?.startElementId);
    const endElement = elements.find(el => el.id === conn?.endElementId);

    const startOutside = getPointOutsideElement(startElement, startPoint, endPoint, startSide);
    const endOutside = getPointOutsideElement(endElement, endPoint, startPoint, endSide);

    const obstacles = elements
      .filter(
        (el) =>
          !el.isDeleted &&
          el.id !== conn?.startElementId &&
          el.id !== conn?.endElementId &&
          el.type !== "arrow" &&
          el.type !== "line"
      )
      .map((el) => ({ x: el.x, y: el.y, width: el.width, height: el.height }));
    const controlPoints = stableRouter({
      key: element.id,
      start: startOutside,
      end: endOutside,
      startSide,
      endSide,
      obstacles,
    });

    // --- Draw Sharp Path ---
    ctx.beginPath();
    ctx.moveTo(startOutside.x, startOutside.y);

    // Draw through all control points
    for (const pt of controlPoints) {
        ctx.lineTo(pt.x, pt.y);
    }

    // Final segment to end
    ctx.lineTo(endOutside.x, endOutside.y);

    // Draw Curved Path
    // const points = [startOutside, ...controlPoints, endOutside];

    // ctx.beginPath();
    // ctx.moveTo(points[0].x, points[0].y);

    // for (let i = 1; i < points.length - 1; i++) {
    //     const midX = (points[i].x + points[i + 1].x) / 2;
    //     const midY = (points[i].y + points[i + 1].y) / 2;
    //     ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
    // }

    // // Last segment: curve to final point
    // const penultimate = points[points.length - 2];
    // const last = points[points.length - 1];
    // ctx.quadraticCurveTo(penultimate.x, penultimate.y, last.x, last.y);


    ctx.stroke();

    // --- Arrowhead ---
    let arrowAngle: number;

    if (endSide) {
        switch (endSide) {
            case 'top': arrowAngle = Math.PI / 2; break;
            case 'bottom': arrowAngle = -Math.PI / 2; break;
            case 'left': arrowAngle = 0; break;
            case 'right': arrowAngle = Math.PI; break;
            default: arrowAngle = 0;
        }
    } else {
        const last = controlPoints.length > 0
            ? controlPoints[controlPoints.length - 1]
            : startOutside;
        const dx = endOutside.x - last.x;
        const dy = endOutside.y - last.y;
        arrowAngle = Math.atan2(dy, dx);
    }

    drawModernArrowhead(ctx, endOutside, arrowAngle, arrowSize);

    ctx.restore();

};

function getPointOutsideElement(
    element: DrawElement | undefined,
    fromPoint: Point,
    toPoint: Point,
    forceSide?: 'top' | 'bottom' | 'left' | 'right'
): Point {
    if (!element) return fromPoint;
    const padding = 6;

    // Single anchor resolver: real per-type geometry. The clearance offset
    // keeps the historical axis-aligned behavior for stored sides.
    const base = resolveAnchor(element, {
        side: forceSide ?? undefined,
        toward: toPoint,
    });

    switch (forceSide) {
        case 'top':
            return { x: base.x, y: base.y - padding };
        case 'bottom':
            return { x: base.x, y: base.y + padding };
        case 'left':
            return { x: base.x - padding, y: base.y };
        case 'right':
            return { x: base.x + padding, y: base.y };
        default: {
            // No stored side: push out from the resolved boundary point
            // along the exit direction.
            const cx = element.x + element.width / 2;
            const cy = element.y + element.height / 2;
            const dx = base.x - cx;
            const dy = base.y - cy;
            const m = Math.hypot(dx, dy) || 1;
            return { x: base.x + (dx / m) * padding, y: base.y + (dy / m) * padding };
        }
    }
}

function drawModernArrowhead(
    ctx: CanvasRenderingContext2D,
    point: Point,
    angle: number,
    size: number
) {
    ctx.save();
    ctx.translate(point.x, point.y);
    ctx.rotate(angle);

    ctx.beginPath();
    // Sleeker arrowhead: longer and narrower
    ctx.moveTo(0, 0);
    ctx.lineTo(-size * 1.2, -size * 0.45);
    ctx.lineTo(-size * 0.7, 0);
    ctx.lineTo(-size * 1.2, size * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}