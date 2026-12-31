import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { BACKGROUND_CONTEXT as context, isChordError, sessionOf, until } from "@earendil-works/pi-roam/v1";
import { Machine, ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import { OneThing } from "@earendil-works/pi-roam/v1/server";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { ids, owner, person, testServer, thingsStore, within } from "@earendil-works/pi-roam/v1/testing";
import { Discovery } from "../src/discovery.ts";

test("the session probe only reports on its own local folder for people with access", async (t) => {
	const server = await testServer({ plugins: [process.cwd()] }, context);
	t.after(() => server.close(context));
	const user = await owner(server, context);
	const folder = ids.folder(join(server.home, "app"));
	await mkdir(folder);
	const { session, machine } = await server.host.root(async (ctx) => {
		const store = await thingsStore(server.host, ctx);
		const device = await ctx.get(OneThing, { kind: ThisDevice.name });
		const machine = ids.thing(await until(device.thing, (id) => !!id, within("This device", ctx)), Machine);
		const session = await store.makeWorkspace(
			{
				workspace: store.pi,
				kind: SessionWorkspace.name,
				name: "Test",
				by: { kind: "person", person: user.person },
				input: { location: { kind: "folder", location: { folder, machine } } },
			},
			ctx,
		);
		return { session: sessionOf(session), machine };
	}, context);
	const client = await server.client(user, context);
	await client.root(async (ctx) => {
		const api = await ctx.get(Discovery, { session });
		await writeFile(join(server.home, "vite.config.ts"), "");
		assert.equal(await api.detect({ folder, machine }, ctx), false);
		assert.equal(await api.detect({ folder: ids.folder(server.home), machine }, ctx), false);
		await writeFile(join(folder, "package.json"), '{"scripts":{"dev":"vite"}}');
		assert.equal(await api.detect({ folder, machine }, ctx), true);
		assert.equal(await api.detect({ folder, machine: ids.thing("remote", Machine) }, ctx), false);
	}, context);
	for (const role of ["viewer", "participant"] as const) {
		// Participants can send, but cannot use the local device.
		const reader = await person(server, { name: role, in: [session], role }, context);
		const restricted = await server.client(reader, context);
		await assert.rejects(
			restricted.root(async (ctx) => {
				const api = await ctx.get(Discovery, { session });
				await api.detect({ folder, machine }, ctx);
			}, context),
			(err) => isChordError(err, "forbidden"),
		);
	}
	assert.deepEqual(server.errors, []);
});
