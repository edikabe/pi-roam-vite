import assert from "node:assert/strict";
import { mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT as context, withTicks } from "@earendil-works/pi-roam/v1";
import { ids, kindServer } from "@earendil-works/pi-roam/v1/testing";
import { Dashboard, Server } from "../src/contract.ts";
import { denied } from "../src/messages.ts";
import { vite } from "../src/plugin.ts";
import { server } from "../src/server.ts";

test("dashboard checks the source panel across workspaces, rejects stale stops and rechecks access", async (t) => {
	const folder = await mkdtemp(`${tmpdir()}/vite-board-`);
	await symlink(`${process.cwd()}/node_modules`, `${folder}/node_modules`);
	await writeFile(`${folder}/index.html`, "<title>Dashboard</title>");
	t.after(() => rm(folder, { recursive: true, force: true }));
	let allowed = true;
	const k = await kindServer(
		{
			name: vite.name,
			root: fileURLToPath(new URL("../", import.meta.url)),
			server: server(
				async () => {
					if (!allowed) throw denied("deviceRequired");
				},
				() => `${process.cwd()}/package.json`,
			),
		},
		Dashboard,
		context,
	);
	t.after(() => k.close());
	const person = await k.person("Alex");
	const party = { kind: "person" as const, person: person.person };
	const where = await k.workspace(ids.session("source"));
	const board = await k.thingIn(k.pi);
	await k.role(k.pi, board, party, "editor");
	await k.role(where, where, party, "editor");
	const thing = await k.things.make(
		{
			kind: Server.name,
			workspace: where,
			name: "App",
			input: { config: { folder, port: 0, lan: false } },
			by: party,
		},
		context,
	);
	await k.holding(person, k.pi, board, async (ref, ctx) => {
		const panel = withTicks(await ctx.get(Server.contract, { thing, workspace: where }), "control");
		assert.ok(panel);
		await panel.start(ctx);
		const list = async () => (await ref.instances!({}, ctx)).servers;
		const [row] = await list();
		assert.equal(row?.folder, folder);
		assert.equal(row.workspace, where);
		assert.equal((await panel.instances({}, ctx)).servers.length, 1);
		const stop = { thing, startedAt: row.startedAt, restart: false };
		await ref.operate!({ ...stop, restart: true }, ctx);
		await assert.rejects(ref.operate!(stop, ctx));
		const [active] = await list();
		assert.notEqual(active.startedAt, row.startedAt);
		const updated = { ...stop, startedAt: active.startedAt };
		allowed = false;
		assert.equal((await list())[0]?.canControl, false);
		await assert.rejects(ref.operate!(updated, ctx));
		allowed = true;
		await k.role(where, thing, party, "none");
		assert.deepEqual(await list(), []);
		await assert.rejects(ref.operate!(updated, ctx));
		await k.role(where, thing, party, "editor");
		await ref.operate!(updated, ctx);
		assert.deepEqual(await list(), []);
		const saved = { folder, port: 5181, lan: false, script: "dev:local" };
		await panel.configure(saved, ctx);
		allowed = false;
		await assert.rejects(panel.demo(ctx));
		allowed = true;
		await panel.demo(ctx);
		const [demo] = await list();
		assert.equal(panel.isDemo.value, true);
		assert.match(demo.folder, /\/Alto$/);
		assert.equal(demo.lanUrl, "");
		await assert.rejects(panel.demo(ctx));
		await panel.share({ binding: "" }, ctx);
		await ref.operate!({ thing, startedAt: demo.startedAt, restart: true }, ctx);
		const [again] = await list();
		assert.equal(again.folder, demo.folder);
		await ref.operate!({ thing, startedAt: again.startedAt, restart: false }, ctx);
		assert.equal(panel.isDemo.value, false);
		assert.deepEqual(panel.config.value, saved);
	});
});
