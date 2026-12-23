import assert from "node:assert/strict";
import { mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { test } from "node:test";
import { openRelay } from "../relay.ts";
import { Runner } from "../runner.ts";

const ports = [45872, 45873, 45874, 45875];
async function fixture(name: string) {
	const folder = await mkdtemp(`${tmpdir()}/vite-${name}-`);
	await symlink(`${process.cwd()}/node_modules`, `${folder}/node_modules`);
	await writeFile(`${folder}/index.html`, `<title>${name}</title>`);
	return { folder, lan: false, port: 0 };
}
test("concurrent projects have independent ports, previews and lifecycle", async () => {
	const a = new Runner(),
		b = new Runner(),
		other = new Runner();
	const x = await fixture("alpha"),
		y = await fixture("beta");
	try {
		await Promise.all([a.run("start", x, ports), b.run("start", y, ports)]);
		assert.equal(a.status.phase, "running", a.status.detail);
		assert.equal(b.status.phase, "running", b.status.detail);
		assert.notEqual(a.status.url, b.status.url);
		const html = async (r: Runner) => (await fetch(r.status.url)).text();
		assert.match(await html(a), /<title>alpha/);
		assert.match(await html(b), /<title>beta/);
		await other.run("start", { ...x, port: Number(new URL(a.status.url).port) }, ports);
		assert.equal(other.status.phase, "error");
		assert.match(await html(a), /<title>alpha/);
		const pid = a.child?.pid;
		await a.run("restart", x, ports);
		assert.notEqual(a.child?.pid, pid);
		assert.match(await html(a), /<title>alpha/);
		await a.run("stop", x, ports);
		assert.equal(a.status.phase, "idle");
		assert.match(await html(b), /<title>beta/);
	} finally {
		await Promise.all([a.dispose(), b.dispose(), other.dispose()]);
		for (const c of [x, y]) await rm(c.folder, { recursive: true, force: true });
	}
});
test("missing project does not start a child", async () => {
	const r = new Runner();
	await r.run("start", { folder: "", port: 0, lan: false }, ports);
	assert.equal(r.status.phase, "error");
	assert.equal(r.child, undefined);
});

test("project output never appears in the shared status", async () => {
	const config = await fixture("failure");
	const runner = new Runner();
	try {
		await writeFile(`${config.folder}/vite.config.mjs`, `throw new Error('test-only-sensitive-marker')`);
		await runner.run("start", config, ports);
		assert.equal(runner.status.phase, "error");
		assert.equal(JSON.stringify(runner.status).includes("test-only-sensitive-marker"), false);
	} finally {
		await runner.dispose();
		await rm(config.folder, { recursive: true, force: true });
	}
});
test("refuse filesystem and home roots including symlink aliases", async () => {
	const dir = await mkdtemp(`${tmpdir()}/vite-root-`);
	try {
		await symlink(homedir(), `${dir}/alias`);
		for (const folder of ["/", homedir(), `${dir}/alias`]) {
			const r = new Runner();
			await r.run("start", { folder, port: 0, lan: false }, ports);
			assert.match(r.status.detail, /racine/);
			assert.equal(r.child, undefined);
		}
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
});

test("restart saves the new settings between stop and start, never publishing the old URL", async () => {
	const r = new Runner();
	const config = await fixture("sharing");
	try {
		await r.run("start", config, ports);
		assert.equal(r.status.phase, "running");
		let saved = false;
		await r.run("restart", { ...config, port: ports[3] }, ports, async () => {
			assert.equal(r.child, undefined);
			assert.equal(r.status.url, "");
			assert.ok(r.busy);
			saved = true;
		});
		assert.ok(saved);
		assert.equal(r.status.url, `http://127.0.0.1:${ports[3]}`);
	} finally {
		await r.dispose();
		await rm(config.folder, { recursive: true, force: true });
	}
});

test("launch saves before starting and never runs if saving fails", async () => {
	const r = new Runner();
	const config = await fixture("launch");
	try {
		await r.run("start", config, ports, async () => {
			throw Error("save failed");
		});
		assert.equal(r.status.phase, "error");
		assert.equal(r.child, undefined);
		let saved = false;
		await r.run("start", config, ports, async () => {
			assert.equal(r.child, undefined);
			saved = true;
		});
		assert.ok(saved);
		assert.equal(r.status.phase, "running");
	} finally {
		await r.dispose();
		await rm(config.folder, { recursive: true, force: true });
	}
});

test("relay serves the same Vite app, closing it keeps local access and the same process", async () => {
	const r = new Runner();
	const config = await fixture("dual");
	try {
		await r.run("start", config, ports);
		const url = r.status.url;
		const pid = r.child?.pid;
		const stop = await openRelay("127.0.0.1", 45876, Number(new URL(url).port));
		const other = "http://127.0.0.1:45876";
		try {
			const [a, b] = await Promise.all([fetch(url), fetch(other)]);
			assert.equal(await a.text(), await b.text());
		} finally {
			stop();
		}
		await assert.rejects(fetch(other));
		await r.share({ ...config, lan: true, binding: "missing@10.0.0.1" }, async () => {});
		assert.equal(r.status.lanUrl, "");
		assert.equal(r.status.url, url);
		assert.ok(r.status.detail);
		await r.share(config, async () => {});
		assert.equal(r.status.detail, "");
		assert.equal(r.child?.pid, pid);
		assert.match(await (await fetch(url)).text(), /<title>dual/);
	} finally {
		await r.dispose();
		await rm(config.folder, { recursive: true, force: true });
	}
});

test("dev:debug launches in the frame, never passing --open, and survives restart", async () => {
	const config = await fixture("debug");
	const r = new Runner();
	try {
		await writeFile(
			`${config.folder}/package.json`,
			JSON.stringify({ scripts: { dev: "vite", "dev:debug": "vite --open /?debug=1" } }),
		);
		for (const mode of ["start", "restart"] as const) {
			await r.run(mode, { ...config, script: "dev:debug" }, ports);
			assert.equal(r.status.phase, "running", r.status.detail);
			assert.equal(r.status.url, `http://127.0.0.1:${ports[0]}/?debug=1`);
			assert.ok(!r.child?.spawnargs.some((a) => a.includes("--open")));
			assert.match(await (await fetch(r.status.url)).text(), /<title>debug/);
		}
		await r.run("restart", { ...config, script: "dev" }, ports);
		assert.equal(r.status.url, `http://127.0.0.1:${ports[0]}`);
		await r.run("restart", { ...config, script: "dev:missing" }, ports);
		assert.equal(r.status.phase, "error");
		assert.equal(r.child, undefined);
	} finally {
		await r.dispose();
		await rm(config.folder, { recursive: true, force: true });
	}
});
