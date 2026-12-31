import assert from "node:assert/strict";
import { test } from "node:test";
import { BACKGROUND_CONTEXT as context, isChordError, SelectionList, until } from "@earendil-works/pi-roam/v1";
import { MyPreferences } from "@earendil-works/pi-roam/v1/preferences";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { owner, person, testServer, thingsStore } from "@earendil-works/pi-roam/v1/testing";
import { Server } from "../src/contract.ts";
import { panels, showStatus } from "../src/sidebar/model.ts";

test("the sidebar lists only readable panels inside sessions and saves visibility per person", async (t) => {
	const server = await testServer({ plugins: [process.cwd()] }, context);
	t.after(() => server.close(context));
	const user = await owner(server, context);
	const by = { kind: "person" as const, person: user.person };
	const store = await thingsStore(server.host, context);
	const session = await store.makeWorkspace(
		{ workspace: store.pi, kind: SessionWorkspace.name, name: "Shop", by, input: {} },
		context,
	);
	const thing = await store.make({ workspace: session, kind: Server.name, by, name: "Preview", input: {} }, context);
	const guest = await person(server, { name: "Reader", in: [store.pi], role: "viewer" }, context);
	const editor = await person(server, { name: "Editor", in: [store.pi], role: "editor" }, context);
	const params = { screen: "test", selection: panels.name, workspace: store.pi };
	for (const reader of [user, guest, editor]) {
		const client = await server.client(reader, context);
		await client.root(async (ctx) => {
			try {
				const list = await ctx.get(SelectionList, params);
				const { rows } = await until(list.list, (v) => !!v, ctx);
				assert.deepEqual(
					rows.map(({ row, parent }) => [row, parent]),
					reader === guest ? [] : [[thing, session]],
				);
			} catch (error) {
				// Pi 1.10 reserves thing selections for owners. 1.12 filters their rows per reader.
				if (reader === user || !isChordError(error, "forbidden")) throw error;
				assert.deepEqual(error.details, {
					message: { namespace: "pi.things", key: "selectionOwners", params: [] },
				});
			}
			const pref = await ctx.get(MyPreferences, { key: showStatus.name });
			assert.deepEqual(await until(pref.current, (v) => !!v, ctx), { version: 1, value: true });
			if (reader === user) {
				await pref.set({ version: 1, value: false }, ctx);
				await until(pref.current, (v) => v.value === false, ctx);
			}
		}, context);
	}
	assert.deepEqual(server.errors, []);
});
