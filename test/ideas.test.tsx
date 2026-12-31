import assert from "node:assert/strict";
import { test } from "node:test";
import { Composer } from "@earendil-works/elanor-react";
import { allow, constant, BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { ModelProvider } from "@earendil-works/pi-roam/v1/providers";
import { ConversationChoice } from "@earendil-works/pi-roam/v1/sessions";
import { ids, ROOT_CONVERSATION } from "@earendil-works/pi-roam/v1/testing";
import { pageStandIns, standInValue } from "@earendil-works/pi-roam/v1/testing/page";
import { useRef, useState } from "react";
import { composerFor, DraftLink, deliverCapture } from "../src/delivery.tsx";
import { Ideas } from "../src/suggestion-ui.tsx";
import { type Selection, Suggestions } from "../src/suggestions.ts";
import viteWeb from "../src/web.tsx";

test("current composer submits the visible suggestion; switching model hides stale results without resending", async () => {
	const pi = ids.workspace("pi"),
		session = ids.session("session");
	const chosen = {
		model: ids.model("tree-vision"),
		provider: ids.thing("test", ModelProvider),
		thinking: "off" as const,
	};
	const model = standInValue(chosen);
	const seen: Selection[] = [];
	const pending = Promise.withResolvers<void>();
	const page = await pageStandIns(
		{
			tree: { workspace: pi, kind: ids.kind("pi.things.pi"), name: "Root" },
			builtIns: ["things", "transcript", "mentions", "preferences", "coding"],
			facets: [{ name: "edikabe.vite", facet: viteWeb }],
			address: `/w/${pi}`,
			serve: [
				{
					serve: (host) =>
						host.serve(
							ConversationChoice,
							(_params, _who, _grant, self) => ({
								model: model.watch(self),
								archived: constant(false),
								name: constant(null),
							}),
							{ admit: () => constant(allow({ granted: [] })) },
						),
				},
				{
					session,
					serve: (host) =>
						host.serve(
							Suggestions,
							() => ({
								suggest: async (input) => {
									seen.push(input);
									await pending.promise;
									return {
										status: "ok",
										ideas: [{ label: "Retirer cet arbre ?", prompt: "Retire cet arbre." }],
									};
								},
							}),
							{ admit: () => constant(allow({ granted: ["send"] })) },
						),
				},
			],
		},
		context,
	);
	const sent: string[] = [];
	const file = new File(["png"], "vite-test.png", { type: "image/png" });
	let accept = true;
	const where = { workspace: pi, session, conversation: ROOT_CONVERSATION };
	function Screen() {
		const [show, setShow] = useState(false);
		const [marked, annotate] = useState(false);
		const root = useRef<HTMLDivElement>(null);
		const field = root.current;
		const target = composerFor(field ?? undefined);
		return (
			<div data-coding-session="one">
				<div data-attach-drop="">
					<Composer.Root
						defaultValue={["Déjà écrit. "]}
						toText={(v) => v.map((p) => (typeof p === "string" ? p : p.label)).join("")}
						onAttach={(files, details) => {
							if (accept) details.insert(files.map((f) => ({ label: f.name, id: "pending" })));
						}}
						onSubmit={(v) => sent.push(v.map((p) => (typeof p === "string" ? p : p.label)).join(""))}
					>
						<div ref={root} data-composer-field="">
							<DraftLink
								where={where}
								insert={(text) => {
									assert.fail(String(text));
								}}
								focus={() => {}}
							/>
						</div>
					</Composer.Root>
				</div>
				<button type="button" onClick={() => setShow(true)}>
					Select
				</button>
				<button type="button" onClick={() => annotate(true)}>
					Mark
				</button>
				{show && target && field && (
					<Ideas
						key={Number(marked)}
						marks={marked ? [{ kind: "arrow", from: { x: 4, y: 10 }, to: { x: 28, y: 13 } }] : []}
						target={target}
						field={field}
						image={document.createElement("img")}
						box={{ x: 3, y: 7, width: 50, height: 12 }}
						project="Golf"
						profile="dev"
						pick={(value) => {
							assert.ok(deliverCapture(field, field, file, value, target));
						}}
					/>
				)}
			</div>
		);
	}
	const prototype = window.HTMLCanvasElement.prototype;
	const original = prototype.getContext;
	const toBlob = prototype.toBlob;
	try {
		const strokes: string[] = [];
		const noop = () => {};
		Object.defineProperty(prototype, "getContext", {
			configurable: true,
			value: () => ({
				drawImage: noop,
				scale: noop,
				translate: noop,
				save: noop,
				beginPath: noop,
				rect: noop,
				clip: noop,
				moveTo: noop,
				lineTo: noop,
				restore: noop,
				strokeStyle: "",
				stroke() {
					strokes.push(this.strokeStyle);
				},
			}),
		});
		prototype.toBlob = (callback) => callback(new Blob(["pixel"]));
		page.render(<Screen />);
		const { screen, user } = page;
		await user.click(await screen.findByText("Select"));
		const loading = (await screen.findByText("Preparing selection…")).closest("output");
		assert.ok(loading);
		assert.equal(loading.getAttribute("aria-live"), "polite");
		assert.ok(loading.contains(screen.getByText("tree-vision")));
		assert.equal(seen.length, 0);
		page.behavior.setLanguage("fr");
		await screen.findByText("Préparation de la sélection…");
		assert.ok(loading.contains(await screen.findByText("Analyse IA en cours…")));
		assert.equal(seen.length, 1);
		assert.deepEqual(sent, []);
		pending.resolve();
		await screen.findByText(/Retire cet arbre/);
		assert.equal(loading.isConnected, false);
		assert.deepEqual(sent, []);
		await user.click(screen.getByText("Mark"));
		assert.equal(screen.queryByText(/Retire cet arbre/), null);
		await screen.findByText("Préparation de la sélection…");
		const button = await screen.findByText(/Retire cet arbre/);
		assert.equal(screen.queryByText("tree-vision"), null);
		assert.deepEqual(sent, []);
		assert.deepEqual(strokes, ["#ffffff", "#f43f5e"]);
		assert.deepEqual(seen[1]?.targets, [{ kind: "arrow", x: 50, y: 50 }]);
		await user.click(button);
		assert.deepEqual(sent, ["Déjà écrit. vite-test.png Retire cet arbre."]);
		const field = document.querySelector<HTMLElement>("[data-composer-field]");
		assert.ok(field);
		const current = composerFor(field);
		assert.ok(current);
		accept = false;
		assert.equal(deliverCapture(field, field, file, "no upload", current), false);
		accept = true;

		const mode = document.createElement("span");
		mode.dataset.composerChatMode = "on";
		field.append(mode);
		assert.equal(deliverCapture(field, field, file, "wrong chat", current), false);
		mode.remove();
		assert.equal(
			deliverCapture(field, field, file, "wrong session", { ...current, session: ids.session("other") }),
			false,
		);
		assert.equal(sent.length, 1);
		model.set({ ...chosen, model: ids.model("another") });
		await screen.findByText("Modèle changé. Retrace la zone pour relancer l’analyse.");
		assert.equal(screen.queryByText(/Retire cet arbre/), null);
		assert.equal(seen.length, 2);
		assert.equal(seen[0]?.choice.model, "tree-vision");
		assert.equal(seen[0]?.language, "fr");
		assert.equal(seen[0]?.project, "Golf");
		assert.deepEqual(page.errors, []);
	} finally {
		pending.resolve();
		Object.defineProperty(prototype, "getContext", { configurable: true, value: original });
		prototype.toBlob = toBlob;
		await page.close(context);
	}
});
