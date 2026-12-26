import assert from "node:assert/strict";
import { test } from "node:test";
import { inside, mark, targets } from "../src/annotations.ts";
import { pixel, rectangle } from "../src/capture.ts";

test("scaled preview crops at native resolution in any drag direction and clamps to the screenshot", () => {
	const bounds = { x: 120, y: 20, width: 400, height: 300 };
	const a = pixel({ x: 500, y: 420 }, bounds, 800, 600);
	const b = pixel({ x: 90, y: 35.5 }, bounds, 800, 600);
	assert.deepEqual(rectangle(a, b), { x: 0, y: 31, width: 760, height: 569 });
	assert.deepEqual(rectangle(b, a), rectangle(a, b));
});

test("marks point at the clicked pixel and stay inside the selection in any direction", () => {
	const box = { x: 100, y: 100, width: 240, height: 160 };
	const point = { x: 300, y: 115 };
	const arrow = mark("arrow", point, point, box);
	assert.deepEqual(arrow.to, point);
	assert.ok(inside(arrow.from, box));
	assert.deepEqual(mark("arrow", point, { x: -100, y: 600 }, box).to, { x: 100, y: 260 });
	const ring = mark("circle", { x: 101, y: 101 }, { x: 101, y: 101 }, box);
	assert.deepEqual(ring.from, { x: 100, y: 100 });
	assert.ok(inside(ring.to, box));
});

test("AI receives the tip or center within the crop, not a page or screen coordinate", () => {
	const box = { x: 100, y: 100, width: 200, height: 200 };
	const arrow = mark("arrow", { x: 120, y: 200 }, { x: 250, y: 140 }, box);
	const circle = mark("circle", { x: 180, y: 200 }, { x: 220, y: 280 }, box);
	assert.deepEqual(targets(box, [arrow, circle]), [
		{ kind: "arrow", x: 75, y: 20 },
		{ kind: "circle", x: 50, y: 70 },
	]);
	assert.deepEqual(targets({ ...box, width: 60 }, [arrow, circle]), []);
});
