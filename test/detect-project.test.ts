import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { type TestContext, test } from "node:test";
import { isViteProject } from "../src/detect-project.ts";

async function project(t: TestContext) {
	const folder = await mkdtemp(join(tmpdir(), "vite-detect-"));
	t.after(() => rm(folder, { recursive: true, force: true }));
	return folder;
}

test("Vite declarations and CLI commands work even before installing dependencies", async (t) => {
	const folder = await project(t);
	const file = join(folder, "package.json");
	for (const section of ["dependencies", "devDependencies", "optionalDependencies"]) {
		await writeFile(file, JSON.stringify({ [section]: { vite: "workspace:*" } }));
		assert.equal(await isViteProject(folder), true, section);
	}
	for (const command of [
		"vite",
		" vite --host",
		"pnpm exec vite",
		"./node_modules/.bin/vite serve",
		"npx vite build",
	]) {
		await writeFile(file, JSON.stringify({ scripts: { "dev:web": command } }));
		assert.equal(await isViteProject(folder), true, command);
	}
});

test("configuration files alone count, but directories, links and nested projects do not", async (t) => {
	const folder = await project(t);
	const nested = join(folder, "app");
	await mkdir(nested);
	const marker = join(nested, "vite.config.ts");
	await writeFile(marker, "throw new Error('never execute config')");
	await symlink(marker, join(folder, "vite.config.js"));
	await mkdir(join(folder, "vite.config.cjs"));
	assert.equal(await isViteProject(folder), false);
	for (const suffix of ["ts", "mts", "cts", "js", "mjs", "cjs"]) {
		const file = join(nested, `vite.config.${suffix}`);
		await writeFile(file, "throw new Error('never execute config')");
		assert.equal(await isViteProject(nested), true, suffix);
		await rm(file);
	}
});

test("ignore malformed or unsafe manifests, lookalikes, incidental mentions and unusable folders", async (t) => {
	const folder = await project(t);
	for (const path of ["", "relative", "/", homedir(), join(folder, "missing"), folder]) {
		assert.equal(await isViteProject(path), false, path);
	}
	const file = join(folder, "package.json");
	for (const data of [
		"{",
		"null",
		"[]",
		JSON.stringify({ scripts: ["vite"], dependencies: { vite: {} } }),
		JSON.stringify({
			name: "vite",
			description: "vite",
			devDependencies: { vitest: "*", "@vitejs/plugin-react": "*" },
			scripts: { dev: "vitepress dev", test: "vitest", start: "echo vite", other: 42 },
		}),
		JSON.stringify({ dependencies: { vite: "*" }, note: " ".repeat(1024 * 1024) }),
	]) {
		await writeFile(file, data);
		assert.equal(await isViteProject(folder), false);
	}
	await rm(file);
	const other = join(folder, "elsewhere.json");
	await writeFile(other, '{"devDependencies":{"vite":"*"}}');
	await symlink(other, file);
	assert.equal(await isViteProject(folder), false);
});
