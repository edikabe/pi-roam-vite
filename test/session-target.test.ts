import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { ids, kindServer } from "@earendil-works/pi-roam/v1/testing";
import { Server } from "../src/contract.ts";
import { vite } from "../src/plugin.ts";
import { server } from "../src/server.ts";
import { branch, effectiveLocation, retarget } from "../src/session-target.ts";

test("changing targets preserves the preferred port, never the sharing interface or old profile", () => {
	const saved = { folder: "/root", lan: true, binding: "en0", port: 5181, script: "dev:custom" };
	assert.equal(retarget(saved, "/root"), saved);
	assert.deepEqual(retarget(saved, "/work"), { folder: "/work", lan: false, port: 5181 });
});
test("session root → worktree → root: guard a live instance, a stale launch and manual overrides", async (t) => {
	const root = await mkdtemp(join(tmpdir(), "vite-session-"));
	t.after(() => rm(root, { recursive: true, force: true }));
	assert.equal(await branch(root), "");
	const git = (...args: string[]) =>
		execFileSync("git", args, {
			cwd: root,
			env: { PATH: process.env.PATH, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" },
		});
	git("init", "-q", "-b", "primary");
	git("-c", "user.name=Edikabe", "-c", "user.email=test@example.invalid", "commit", "--allow-empty", "-qm", "Initial");
	const work = join(root, ".worktrees", "app");
	git("worktree", "add", "-qb", "feat/app", work);
	for (const [folder, body] of [
		[root, "ROOT_APP"],
		[work, "DEV_APP"],
	] as const) {
		await symlink(join(process.cwd(), "node_modules"), join(folder, "node_modules"));
		await writeFile(join(folder, "index.html"), body);
	}
	let session = root;
	const k = await kindServer(
		{
			name: vite.name,
			root: process.cwd(),
			server: server(
				async () => {},
				undefined,
				async () => session,
			),
		},
		Server,
		context,
	);
	t.after(() => k.close());
	const person = await k.person("Alex");
	const party = { kind: "person" as const, person: person.person };
	const where = await k.workspace(ids.session("source"));
	await k.role(where, where, party, "editor");
	const config = { folder: root, port: 5192, lan: false };
	const thing = await k.things.make(
		{ kind: Server.name, workspace: where, name: "App", input: { config, follow: true }, by: party },
		context,
	);
	await k.holding(person, where, thing, async (panel, ctx) => {
		const inspect = () => panel.target!({}, ctx);
		assert.equal((await inspect()).branch, "primary");
		session = work;
		await assert.rejects(panel.launchTarget!({ config, auto: true }, ctx));
		assert.equal(panel.status!.value.phase, "idle");
		const next = await inspect();
		assert.equal(next.branch, "feat/app");
		assert.equal(next.folder, work);
		await panel.start!(ctx);
		const live = await inspect();
		const url = panel.status!.value.url;
		assert.match(await (await fetch(url)).text(), /DEV_APP/);
		session = root;
		const mismatch = await inspect();
		assert.equal(mismatch.folder, work);
		assert.equal(mismatch.session, root);
		const choice = { follow: true, startedAt: live.startedAt, expected: root };
		await assert.rejects(panel.target!({ ...choice, startedAt: live.startedAt - 1 }, ctx));
		await assert.rejects(panel.target!({ ...choice, expected: work }, ctx));
		await assert.rejects(panel.target!({ follow: true }, ctx));
		assert.equal(panel.status!.value.url, url);
		const back = await panel.target!(choice, ctx);
		assert.equal(back.folder, root);
		assert.equal(panel.status!.value.phase, "idle");
		await panel.start!(ctx);
		assert.match(await (await fetch(panel.status!.value.url)).text(), /ROOT_APP/);
		await panel.stop!(ctx);
		await panel.configure!({ ...config, folder: work }, ctx);
		assert.equal((await inspect()).auto, false);
		assert.equal(panel.config!.value.folder, work);
		await panel.target!({ follow: true, expected: root }, ctx);
		session = "";
		await assert.rejects(panel.start!(ctx));
		assert.equal((await inspect()).folder, root);
	});
	git("-C", work, "switch", "--detach", "-q");
	assert.equal(await branch(work), "");
});

test("the main conversation inherits only an absent override, never explicit nowhere", () => {
	assert.equal(effectiveLocation("root", undefined), "root");
	assert.equal(effectiveLocation("root", "dev"), "dev");
	assert.equal(effectiveLocation("root", null), null);
	assert.equal(effectiveLocation(null, "dev"), "dev");
});
