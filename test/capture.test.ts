import assert from "node:assert/strict";
import { test } from "node:test";
import { pixel, rectangle } from "../capture.ts";

test("scaled preview crops at native resolution in any drag direction and clamps to the screenshot", () => {
	const bounds = { x: 120, y: 20, width: 400, height: 300 };
	const a = pixel({ x: 500, y: 420 }, bounds, 800, 600);
	const b = pixel({ x: 90, y: 35.5 }, bounds, 800, 600);
	assert.deepEqual(rectangle(a, b), { x: 0, y: 31, width: 760, height: 569 });
	assert.deepEqual(rectangle(b, a), rectangle(a, b));
});
