import type { Box, Point } from "./capture.ts";

export type Tool = "arrow" | "circle" | "outline";
export type Mark = { kind: Tool; from: Point; to: Point };
export function inside(p: Point, box: Box) {
	return p.x >= box.x && p.x <= box.x + box.width && p.y >= box.y && p.y <= box.y + box.height;
}
export function confine(p: Point, b: Box) {
	return { x: Math.min(b.x + b.width, Math.max(b.x, p.x)), y: Math.min(b.y + b.height, Math.max(b.y, p.y)) };
}
// All geometry is in the frozen preview's native pixels. The tip is the target.
export function mark(kind: Tool, from: Point, cursor: Point, box: Box): Mark {
	const to = confine(cursor, box);
	if (Math.hypot(to.x - from.x, to.y - from.y) > 4) return { kind, from, to };
	const size = Math.max(2, Math.min(64, Math.min(box.width, box.height) / 5));
	if (kind === "arrow")
		return {
			kind,
			from: confine(
				{
					x: from.x + (from.x > box.x + box.width / 2 ? -size : size),
					y: from.y + (from.y > box.y + box.height / 2 ? -size : size),
				},
				box,
			),
			to: from,
		};
	return {
		kind,
		from: confine({ x: from.x - size / 2, y: from.y - size / 2 }, box),
		to: confine({ x: from.x + size / 2, y: from.y + size / 2 }, box),
	};
}
// Use the very same strokes for the overlay, the model's crop and the attachment.
export function paint(ctx: CanvasRenderingContext2D, box: Box, marks: readonly Mark[]) {
	if (!marks.length) return;
	ctx.save();
	ctx.beginPath();
	ctx.rect(box.x, box.y, box.width, box.height);
	ctx.clip();
	ctx.lineJoin = "round";
	ctx.lineCap = "round";
	const weight = Math.max(2, Math.min(10, Math.max(box.width, box.height) / 135));
	for (const { kind, from, to } of marks) {
		const dx = to.x - from.x,
			dy = to.y - from.y;
		ctx.beginPath();
		if (kind === "circle")
			ctx.ellipse(from.x + dx / 2, from.y + dy / 2, Math.abs(dx / 2), Math.abs(dy / 2), 0, 0, Math.PI * 2);
		else if (kind === "outline") ctx.rect(from.x, from.y, dx, dy);
		else {
			const angle = Math.atan2(dy, dx);
			const head = Math.min(Math.hypot(dx, dy) * 0.46, weight * 5.5);
			ctx.moveTo(from.x, from.y);
			ctx.lineTo(to.x, to.y);
			for (const side of [-0.54, 0.54]) {
				ctx.moveTo(to.x, to.y);
				ctx.lineTo(to.x - head * Math.cos(angle + side), to.y - head * Math.sin(angle + side));
			}
		}
		ctx.strokeStyle = "#ffffff";
		ctx.lineWidth = weight * 1.8;
		ctx.stroke();
		ctx.strokeStyle = "#f43f5e";
		ctx.lineWidth = weight;
		ctx.stroke();
	}
	ctx.restore();
}

// Only relative positions within the crop, never the dimensions of the user's screen.
export function targets(box: Box, marks: readonly Mark[]) {
	return marks.slice(-12).flatMap(({ kind, from, to }) => {
		const center = kind === "arrow" ? to : { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
		return inside(center, box)
			? [
					{
						kind,
						x: Math.round(((center.x - box.x) * 100) / box.width),
						y: Math.round(((center.y - box.y) * 100) / box.height),
					},
				]
			: [];
	});
}
