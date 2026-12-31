import assert from "node:assert/strict";
import { test } from "node:test";
import { BACKGROUND_CONTEXT as context, defineFacet, str } from "@earendil-works/pi-roam/v1";
import { defineMentionType, mentionPart } from "@earendil-works/pi-roam/v1/mentions";
import { ids, ROOT_CONVERSATION } from "@earendil-works/pi-roam/v1/testing";
import { pageStandIns } from "@earendil-works/pi-roam/v1/testing/page";
import {
	type AttacherProps,
	type AttachResult,
	Composer,
	composerPart,
} from "@earendil-works/pi-roam/v1/web/transcript";
import { waitFor } from "@testing-library/dom";
import { useEffect } from "react";
import { composerFor, deliverCapture } from "../src/delivery.tsx";

import viteWeb from "../src/web.tsx";

async function setup() {
	const pi = ids.workspace("pi"),
		session = ids.session("session");
	const mentions = defineMentionType("edikabe.test.png", str());
	let job = Promise.withResolvers<AttachResult>();
	const files: File[] = [];
	function Attach({ report }: AttacherProps) {
		useEffect(
			() =>
				report({
					kind: "attach",
					attach: {
						upload: (file) => {
							files.push(file);
							return job.promise;
						},
					},
				}),
			[report],
		);
		return null;
	}
	const page = await pageStandIns(
		{
			tree: { workspace: pi, kind: ids.kind("pi.things.pi"), name: "Root" },
			builtIns: ["things", "transcript", "mentions", "preferences", "coding"],
			facets: [
				{ name: "edikabe.vite", facet: viteWeb },
				{
					name: "edikabe.test",
					facet: defineFacet((_host, self) =>
						composerPart(self, { slot: "attach", part: "edikabe.test.fake-upload", component: Attach }),
					),
				},
			],
			address: `/w/${pi}`,
		},
		context,
	);
	try {
		const where = { workspace: pi, session, conversation: ROOT_CONVERSATION };
		const sent: unknown[] = [];
		page.render(
			<main data-coding-session="one">
				<div data-attach-drop="">
					<Composer
						draft="local-preview"
						where={where}
						slots={["controls", "attach"]}
						stop={async () => assert.fail("stopped agent")}
						send={async (parts, how) => sent.push({ parts, how })}
					/>
				</div>
			</main>,
		);
		await page.screen.findByRole("button", { name: /Attach/ });
		const field = document.querySelector<HTMLElement>("[data-composer-field]");
		assert.ok(field);
		const composer = composerFor(field);
		assert.ok(composer);
		assert.ok(field.querySelector("[data-composer-stop]"));
		const png = new File(["png"], "vite-test.png", { type: "image/png" });
		return {
			page,
			field,
			composer,
			png,
			sent,
			files,
			mention: mentionPart(mentions, "image", png.name),
			finish: (result: AttachResult) => {
				job.resolve(result);
				job = Promise.withResolvers<AttachResult>();
			},
		};
	} catch (error) {
		await page.close(context);
		throw error;
	}
}

for (const initial of ["", "Déjà écrit."]) {
	test(`adding a capture leaves the ${initial ? "existing" : "empty"} draft editable until manual submission`, async () => {
		const { page, field, composer, png, sent, files, mention, finish } = await setup();
		try {
			const { actions } = composer;
			if (initial) assert.ok(actions.insert(initial));
			assert.ok(deliverCapture(field, field, png, undefined, composer));
			assert.deepEqual(files, [png]);
			assert.equal(actions.getValue().filter((part) => typeof part !== "string").length, 1);
			assert.equal(sent.length, 0);
			finish({ kind: "landed", mention });
			await waitFor(() => assert.ok(!field.querySelector("[data-upload]")));
			assert.equal(actions.getValue().filter((part) => typeof part !== "string").length, 1);
			const text = () =>
				actions
					.getValue()
					.filter((part) => typeof part === "string")
					.join("")
					.trim();
			assert.equal(text(), initial);
			assert.equal(sent.length, 0);
			assert.ok(actions.insert("Mon commentaire.", { at: "end", space: true }));
			assert.ok(text().endsWith("Mon commentaire."));
			assert.equal(sent.length, 0);
			actions.submit();
			await waitFor(() => assert.equal(sent.length, 1));
			assert.deepEqual(page.errors, []);
		} finally {
			await page.close(context);
		}
	});
}

test("Pi composer waits for the PNG, never stops the agent or sends text alone, and restores a failed upload", async () => {
	const { page, field, composer, png, sent, files, mention, finish } = await setup();
	try {
		assert.ok(deliverCapture(field, field, png, "Examine la zone.", composer));
		assert.equal(sent.length, 0);
		finish({ kind: "landed", mention });
		await page.screen.findByRole("button", { name: /Stop/ });
		assert.deepEqual(files, [png]);
		assert.deepEqual(sent, [{ parts: [mention, " Examine la zone."], how: { whenBusy: "steer", to: "agent" } }]);
		assert.ok(deliverCapture(field, field, png, "Modifie la forme.", composer));
		finish({ kind: "failed", why: "failed PNG" });
		await page.screen.findByText(/failed PNG/);
		assert.equal(sent.length, 1);
		assert.ok(composer.actions.getValue().some((p) => typeof p === "string" && p.includes("Modifie la forme.")));
		assert.deepEqual(page.errors, []);
	} finally {
		await page.close(context);
	}
});
