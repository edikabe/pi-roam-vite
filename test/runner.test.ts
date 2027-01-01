import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { homedir, tmpdir } from "node:os";
import { test } from "node:test";
import { openRelay } from "../src/relay.ts";
import { Runner } from "../src/runner.ts";

const ports = [45872, 45873, 45874, 45875];
async function fixture(name: string) {
	const folder = await mkdtemp(`${tmpdir()}/vite-${name}-`);
	await symlink(`${process.cwd()}/node_modules`, `${folder}/node_modules`);
	await writeFile(`${folder}/index.html`, `<title>${name}</title>`);
	return { folder, lan: false, port: 0 };
}
test("an internal worktree serves its own application, not the parent project", async () => {
	const root = await fixture("integration");
	const folder = `${root.folder}/.worktrees/feature`;
	const runner = new Runner();
	try {
		await mkdir(folder, { recursive: true });
		await symlink(`${process.cwd()}/node_modules`, `${folder}/node_modules`);
		await writeFile(`${folder}/index.html`, "<title>feature</title>");
		await runner.run("start", { ...root, folder }, ports);
		assert.equal(runner.status.phase, "running", runner.status.detail);
		assert.match(await (await fetch(runner.status.url)).text(), /<title>feature/);
	} finally {
		await runner.dispose();
		await rm(root.folder, { recursive: true, force: true });
	}
});
test("concurrent projects have independent ports, previews and lifecycle", async () => {
	const a = new Runner(),
		b = new Runner(),
		other = new Runner();
	const x = await fixture("alpha"),
		y = await fixture("beta"),
		z = await fixture("gamma");
	try {
		await Promise.all([a.run("start", x, ports), b.run("start", y, ports)]);
		assert.equal(a.status.phase, "running", a.status.detail);
		assert.equal(b.status.phase, "running", b.status.detail);
		assert.notEqual(a.status.url, b.status.url);
		const html = async (r: Runner) => (await fetch(r.status.url)).text();
		assert.match(await html(a), /<title>alpha/);
		assert.match(await html(b), /<title>beta/);
		await other.run("start", { ...z, port: ports[0] }, ports);
		assert.equal(other.status.phase, "running", other.status.detail);
		assert.equal(other.status.url, `http://127.0.0.1:${ports[2]}`);
		assert.match(await html(other), /<title>gamma/);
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
		for (const c of [x, y, z]) await rm(c.folder, { recursive: true, force: true });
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
			assert.equal(r.status.detail, "folderRoot");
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

test("skip external listeners, wrap once, and retry the original preference on restart", async () => {
	const runner = new Runner();
	const config = { ...(await fixture("port-preference")), port: ports[1] };
	const first = createServer(),
		second = createServer();
	try {
		await Promise.all(
			[first, second].map(
				(s, i) =>
					new Promise<void>((resolve, reject) => {
						s.once("error", reject);
						s.listen(ports[i + 1], "127.0.0.1", resolve);
					}),
			),
		);
		await runner.run("start", config, ports);
		assert.equal(runner.status.url, `http://127.0.0.1:${ports[3]}`);
		await runner.run("restart", config, ports.slice(0, 3));
		assert.equal(runner.status.url, `http://127.0.0.1:${ports[0]}`);
		await runner.run("restart", config, ports.slice(1, 3));
		assert.equal(runner.status.detail, "portUnavailable");
		assert.equal(runner.child, undefined);
		await new Promise<void>((resolve) => first.close(() => resolve()));
		await runner.run("restart", config, ports);
		assert.equal(runner.status.url, `http://127.0.0.1:${ports[1]}`);
	} finally {
		first.close();
		second.close();
		await runner.dispose();
		await rm(config.folder, { recursive: true, force: true });
	}
});

test("automatic selection avoids a localhost port occupied only on IPv6", async (t) => {
	const listener = createServer();
	const runner = new Runner();
	const config = await fixture("ipv6");
	try {
		try {
			await new Promise<void>((resolve, reject) => {
				listener.once("error", reject);
				listener.listen(ports[0], "::1", resolve);
			});
		} catch (e) {
			if (e instanceof Error && "code" in e && (e.code === "EADDRNOTAVAIL" || e.code === "EAFNOSUPPORT"))
				return t.skip("No IPv6 loopback");
			throw e;
		}
		await runner.run("start", config, ports);
		assert.equal(runner.status.url, `http://127.0.0.1:${ports[1]}`);
	} finally {
		listener.close();
		await runner.dispose();
		await rm(config.folder, { recursive: true, force: true });
	}
});

test("preview bridge keeps the project config and mode, serves the renderer locally and cleans up on stop", async () => {
	const project = await fixture("bridge");
	const runner = new Runner(`${process.cwd()}/package.json`);
	try {
		const config = `export default ({mode})=>({plugins:[{name:'project',transformIndexHtml(html){return html.replace('bridge','site-'+mode)}}]})`;
		await writeFile(`${project.folder}/custom.mjs`, config);
		await writeFile(
			`${project.folder}/package.json`,
			JSON.stringify({ scripts: { "dev:mock": "vite --config custom.mjs --mode mock" } }),
		);
		await runner.run("start", { ...project, script: "dev:mock" }, ports);
		assert.equal(runner.status.phase, "running");
		const url = runner.status.url;
		const html = await (await fetch(url)).text();
		assert.match(html, /<title>site-mock/);
		assert.match(html, /__edikabe_vite__\/bridge.js/);
		const source = await (await fetch(`${url}/__edikabe_vite__/bridge.js`)).text();
		assert.match(source, /edikabe.vite.snapshot.v1/);
		assert.match(await (await fetch(`${url}/__edikabe_vite__/render.js`)).text(), /html2canvas-pro/);
		const wrapper = runner.child?.spawnargs.find((arg) => arg.endsWith("/preview.mjs"));
		assert.ok(wrapper);
		await runner.run("stop", project, ports);
		assert.equal(existsSync(wrapper), false);
		assert.equal(await readFile(`${project.folder}/custom.mjs`, "utf8"), config);
	} finally {
		await runner.dispose();
		await rm(project.folder, { recursive: true, force: true });
	}
});

test("Alto runs from a private temporary copy and never launches the configured project", async (t) => {
	const runner = new Runner(`${process.cwd()}/package.json`);
	t.after(() => runner.dispose());
	const saved = { folder: "/missing/project", port: 5192, lan: true, binding: "unavailable", script: "dev:missing" };
	await runner.run("demo", saved, ports);
	assert.equal(runner.status.phase, "running", runner.status.detail);
	const demo = runner.demo;
	assert.ok(demo);
	assert.ok(demo.folder.endsWith("/Alto"));
	assert.equal(demo.lan, false);
	assert.equal(runner.status.lanUrl, "");
	const html = await (await fetch(runner.status.url)).text();
	assert.match(html, /Alto · Dolomites/);
	assert.match(html, /__edikabe_vite__\/bridge.js/);
	const source = `${demo.folder}/index.html`;
	await writeFile(source, "<title>Edited copy</title>");
	const other = new Runner(`${process.cwd()}/package.json`);
	t.after(() => other.dispose());
	await other.run("demo", saved, ports);
	const copy = other.demo;
	assert.ok(copy);
	assert.notEqual(copy.folder, demo.folder);
	assert.match(await (await fetch(other.status.url)).text(), /Alto · Dolomites/);
	await other.dispose();
	assert.equal(existsSync(copy.folder), false);
	await runner.run("restart", saved, ports);
	assert.equal(runner.status.phase, "running");
	assert.match(await (await fetch(runner.status.url)).text(), /Edited copy/);
	assert.match(await readFile("example/index.html", "utf8"), /Alto · Dolomites/);
	await runner.run("stop", saved, ports);
	assert.equal(runner.demo, undefined);
	assert.equal(existsSync(demo.folder), false);
	await runner.run("demo", saved, []);
	assert.equal(runner.status.detail, "portUnavailable");
	assert.equal(runner.demo, undefined);
});
