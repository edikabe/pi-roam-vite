import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { profiles } from "../src/scripts.ts";

test("discover only dev and dev:*; keep Vite options, extract local URLs, reject arbitrary commands", async () => {
	const dir = await mkdtemp(`${tmpdir()}/vite-profiles-`);
	try {
		assert.deepEqual(await profiles(dir), []);
		const scripts = {
			dev: "vite --host 0.0.0.0 --port 9999 --mode demo",
			"dev:debug": `npm run dev -- --open="/game?debug=1&level=2#play"`,
			"dev:open": "vite --open",
			"dev:mac": "open http://localhost:5555/play && vite",
			"dev:other": "vite --open https://example.com",
			"dev:bad": "vite && echo nope",
			"dev:cycle": "npm run dev:cycle",
			devtools: "vite",
			"dev:": "vite",
			build: "vite build",
		};
		await writeFile(`${dir}/package.json`, JSON.stringify({ scripts }));
		const rows = await profiles(dir);
		assert.deepEqual(
			rows.map((r) => r.name),
			Object.keys(scripts).slice(0, 7),
		);
		assert.deepEqual(
			rows.map((r) => r.launch),
			[
				{ args: ["--mode", "demo"], path: "" },
				{ args: ["--mode", "demo"], path: "/game?debug=1&level=2#play" },
				{ args: [], path: "/" },
				{ args: [], path: "/play" },
				null,
				null,
				null,
			],
		);
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
});
