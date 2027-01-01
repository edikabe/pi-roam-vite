import assert from "node:assert/strict";
import { test } from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { pageStandIns, standIn, standInValue } from "@earendil-works/pi-roam/v1/testing/page";
import { PageView, usePageView } from "@earendil-works/pi-roam/v1/web";
import { AttachDrop } from "@earendil-works/pi-roam/v1/web/transcript";
import { destination } from "../src/capture.ts";
import { Dashboard, empty, type OperationArgs, Overview, Preview, Server } from "../src/contract.ts";
import { invalidRequest } from "../src/messages.ts";
import { Capture } from "../src/selection.tsx";
import viteWeb from "../src/web.tsx";

function Page() {
	return <PageView current page={usePageView()} />;
}

test("the same panel localizes settings, status and refusals without losing form input", async () => {
	const pi = ids.workspace("pi");
	const thing = ids.thing("project", Server);
	const config = standInValue(empty);
	const isDemo = standInValue<boolean>(false);
	let launches = 0;
	let target = { folder: "", session: "", branch: "", startedAt: 0, auto: false };
	let switches = 0;
	const status = standInValue({ phase: "error", detail: "nodeMissing", url: "", lanUrl: "" });
	const page = await pageStandIns(
		{
			tree: {
				workspace: pi,
				kind: ids.kind("pi.things.pi"),
				name: "Root",
				things: [{ thing, kind: Server.name, name: "Demo", ticks: ["read", "control"] }],
			},
			serve: [
				standIn(Server, ({ self }) => ({
					instances: async () => ({ servers: [] }),
					operate: async () => null,
					config: () => config.watch(self),
					isDemo: () => isDemo.watch(self),
					demo: async () => {
						launches++;
						isDemo.set(true);
						config.set({ ...empty, folder: "/tmp/demo/Alto", script: "dev" });
						status.set({ phase: "running", url: "http://127.0.0.1:5173", lanUrl: "", detail: "" });
						return null;
					},
					status: () => status.watch(self),
					start: async () => null,
					stop: async () => {
						isDemo.set(false);
						config.set(empty);
						status.set({ phase: "idle", url: "", lanUrl: "", detail: "" });
						return null;
					},
					restart: async () => null,
					configure: async () => null,
					target: async (args) => {
						if (args.follow) {
							assert.deepEqual(args, { follow: true, expected: "/root/app", startedAt: 7 });
							switches++;
							target = { ...target, folder: target.session, branch: "primary" };
							config.set({ ...empty, folder: target.folder });
							status.set({ phase: "idle", url: "", lanUrl: "", detail: "" });
						}
						return target;
					},
					launchTarget: async () => {
						throw invalidRequest("absolutePath");
					},
					share: async () => null,
					networks: async () => ({ interfaces: [] }),
					scripts: async () => ({ scripts: [] }),
					launch: async () => {
						throw invalidRequest("absolutePath");
					},
				})),
			],
			builtIns: ["things", "transcript", "mentions", "preferences", "coding"],
			facets: [{ name: "edikabe.vite", facet: viteWeb }],
			address: `/w/${pi}/t/${thing}?view=${Preview}`,
		},
		context,
	);
	try {
		page.render(<Page />);
		const { screen } = page;
		await screen.findByText("Node.js not found.");
		const demo = screen.getByRole("button", { name: "Try Alto" });
		const port = screen.getByLabelText("Preferred port");
		const launch = screen.getByLabelText("Launch profile");
		const form = port.closest("form");
		assert.ok(form);
		assert.equal(launch.closest("form"), form);
		assert.equal(screen.getByRole("button", { name: "Start Vite" }).closest("form"), form);
		await page.user.selectOptions(port, "5178");
		const field = screen.getByLabelText("Project folder");
		const share = screen.getByRole("checkbox", { name: "Share on the network" });
		await page.user.type(field, "demo");
		await page.user.click(screen.getByRole("button", { name: "Servers" }));
		await screen.findByText("No Vite servers running in your accessible projects.");
		await page.user.click(screen.getByRole("button", { name: /Back to preview/ }));
		page.behavior.setLanguage("fr-CA");
		await screen.findByText("Node.js introuvable.");
		assert.equal(screen.getByLabelText("Port préféré"), port);
		assert.equal(screen.getByDisplayValue("5178"), port);
		assert.equal(screen.getByLabelText("Lancement"), launch);
		assert.equal(screen.getByLabelText("Dossier du projet"), field);
		assert.equal(screen.getByDisplayValue("demo"), field);
		assert.equal(screen.getByRole("checkbox", { name: "Ouvrir sur le réseau" }), share);
		await page.user.click(screen.getByRole("button", { name: "Démarrer Vite" }));
		await screen.findByText("Saisis un chemin absolu.");
		page.behavior.setLanguage("en-GB");
		await screen.findByText("Node.js not found.");
		await screen.findByText("Enter an absolute path.");
		page.behavior.setLanguage("fr");
		assert.equal(await screen.findByRole("button", { name: "Essayer Alto" }), demo);
		await page.user.click(demo);
		await screen.findByText("Démo · Copie supprimée à l’arrêt");
		assert.equal(launches, 1);
		const local = screen.queryByText(/afficher l’aperçu local/);
		if (local) await page.user.click(local);
		const iframe = await screen.findByTitle("Alto · Aperçu Vite");
		assert.match(iframe.getAttribute("src") ?? "", /lang=fr/);
		page.behavior.setLanguage("en");
		await screen.findByText("Demo · Copy deleted on stop");
		assert.match(iframe.getAttribute("src") ?? "", /lang=en/);

		const lanUrl = "http://192.0.2.1:5173";
		config.set({ folder: "/tmp/demo/Alto", port: 0, script: "dev", lan: true, binding: "en0@192.0.2.1" });
		status.set({ phase: "running", url: "http://127.0.0.1:5173", lanUrl, detail: "" });
		const shareAddress = await screen.findByText(lanUrl);
		assert.ok(shareAddress.closest('a[data-prism-external][target="_blank"]'));
		const plain = screen.getByText("http://127.0.0.1:5173");
		assert.ok(plain.closest('a[data-vite-project="browser"][data-prism-external][target="_blank"]'));
		assert.equal(plain.title, "Open in browser");
		const qr = "Open the network URL on a phone";
		assert.ok(!screen.queryByTitle(qr));
		const qrButton = screen.getByRole("button", { name: "QR code" });
		await page.user.click(qrButton);
		await screen.findByTitle(qr);
		await page.user.click(screen.getByRole("button", { name: "Hide QR code" }));
		await page.user.click(screen.getByRole("button", { name: "Select area" }));
		await screen.findByText("Preparing preview…");
		assert.ok(screen.getByText(lanUrl).closest("[inert]"), "network controls stay behind the selection bar");
		assert.ok(!screen.queryByTitle(qr), "QR code should be hidden during selection");
		await page.user.keyboard("{Escape}");
		assert.ok(!screen.getByText(lanUrl).closest("[inert]"));
		assert.ok(!screen.queryByTitle(qr));
		assert.ok(screen.getByRole("button", { name: "QR code" }));
		assert.equal(screen.getByTitle("Alto · Vite preview"), iframe);
		await page.user.click(screen.getByRole("button", { name: "Stop" }));
		await screen.findByDisplayValue("demo");
		assert.ok(screen.getByDisplayValue("5178"));
		target = { folder: "/dev/app", session: "/root/app", branch: "feat/app", startedAt: 7, auto: true };
		config.set({ ...empty, folder: target.folder });
		status.set({ phase: "running", url: "http://127.0.0.1:5174", lanUrl: "", detail: "" });
		await screen.findByText("Following session");
		await screen.findByText("feat/app");
		await screen.findByText("/dev/app");
		await screen.findByText("/root/app");
		page.behavior.setLanguage("fr");
		await screen.findByText("Suivi de la discussion");
		await screen.findByText("Conserver le serveur");
		assert.equal(switches, 0);
		await page.user.click(screen.getByRole("button", { name: "Arrêter et changer de dossier" }));
		await screen.findByDisplayValue("/root/app");
		assert.equal(switches, 1);
		assert.deepEqual(page.errors, []);
	} finally {
		await page.close(context);
	}
});

test("dashboard localizes live, links to previews, and confirms only the original controllable instances", async () => {
	const pi = ids.workspace("pi");
	const thing = ids.thing("dashboard", Dashboard);
	const first = ids.thing("one", Server);
	const server = {
		thing: first,
		workspace: pi,
		folder: "/projects/one",
		url: "http://127.0.0.1:5173/?debug=1",
		lanUrl: "http://10.0.0.3:5173/?debug=1",
		startedAt: Date.now() - 120000,
		script: "dev:debug",
		canControl: true,
	};
	let servers = [
		server,
		{
			...server,
			thing: ids.thing("two", Server),
			folder: "/projects/two",
			url: "http://127.0.0.1:5174",
			lanUrl: "",
			script: "",
			canControl: false,
		},
	];
	const actions: OperationArgs[] = [];
	const page = await pageStandIns(
		{
			tree: {
				workspace: pi,
				kind: ids.kind("pi.things.pi"),
				name: "Root",
				things: [{ thing, kind: Dashboard.name, name: "Vite Dashboard", ticks: ["control"] }],
			},
			serve: [
				standIn(Dashboard, () => ({
					instances: async () => ({ servers }),
					operate: async (args) => {
						actions.push(args);
						if (!args.restart) servers = servers.filter((s) => s.thing !== args.thing);
						return null;
					},
				})),
			],
			builtIns: ["things", "transcript", "mentions", "preferences", "coding"],
			facets: [{ name: "edikabe.vite", facet: viteWeb }],
			address: `/w/${pi}/t/${thing}?view=${Overview}`,
		},
		context,
	);
	try {
		page.render(<Page />);
		const { screen, user } = page;
		await screen.findByText("Running servers · 2");
		assert.ok(screen.getByText("npm run dev:debug"));
		assert.equal(screen.getAllByRole("button", { name: "Stop" }).length, 1);
		assert.equal(screen.getAllByRole("link", { name: "Open panel" }).length, 2);
		await user.click(screen.getByRole("button", { name: "QR code" }));
		assert.ok(screen.getByTitle("Scan to open the project on the same network"));
		assert.ok(
			screen
				.getAllByText(server.lanUrl)
				.every((link: HTMLElement) => link.closest('a[data-prism-external][target="_blank"]')),
		);
		page.behavior.setLanguage("fr");
		await screen.findByText("Serveurs actifs · 2");
		await user.click(screen.getByRole("button", { name: "Relancer" }));
		assert.equal(actions[0]?.restart, true);
		await user.click(screen.getByRole("button", { name: "Tout arrêter" }));
		await user.click(screen.getByRole("button", { name: "Annuler" }));
		assert.equal(actions.length, 1);
		await user.click(screen.getByRole("button", { name: "Tout arrêter" }));
		servers = [
			...servers,
			{ ...server, thing: ids.thing("three", Server), folder: "/projects/three", url: "http://127.0.0.1:5175" },
		];
		await user.click(screen.getByRole("button", { name: "Actualiser" }));
		await screen.findByText("Serveurs actifs · 3");
		await user.click(screen.getByRole("button", { name: "Confirmer l’arrêt" }));
		await screen.findByText("Serveurs actifs · 2");
		assert.deepEqual(
			actions.map((a) => [a.thing, a.restart]),
			[
				[first, true],
				[first, false],
			],
		);
		assert.deepEqual(page.errors, []);
	} finally {
		await page.close(context);
	}
});

test("in-place selection is localized and cancellation leaves the composer untouched", async () => {
	const pi = ids.workspace("pi");
	const frame = { current: document.createElement("div") };
	const controls = { current: document.createElement("div") };
	const changes: boolean[] = [];
	const page = await pageStandIns(
		{
			tree: { workspace: pi, kind: ids.kind("pi.things.pi"), name: "Root" },
			builtIns: ["things", "transcript", "mentions", "preferences", "coding"],
			facets: [{ name: "edikabe.vite", facet: viteWeb }],
			address: `/w/${pi}`,
		},
		context,
	);
	try {
		const files: File[] = [];
		page.render(
			<div data-coding-session="one">
				<AttachDrop
					to={{
						current: {
							attach: (items) => files.push(...items),
							fill: () => assert.fail(),
							insert: () => assert.fail(),
							quote: () => assert.fail(),
						},
					}}
				>
					<div data-composer-field="">Draft</div>
				</AttachDrop>
				<div ref={controls}>
					<Capture frame={frame} controls={controls} onSelecting={(active) => changes.push(active)} />
				</div>
				<div ref={frame}>
					<iframe src="http://127.0.0.1:5173" title="Preview" />
				</div>
			</div>,
		);
		const { screen, user } = page;
		const button = await screen.findByRole("button", { name: "Select area" });
		await user.click(button);
		const preparing = await screen.findByText("Preparing preview…");
		assert.ok(controls.current.contains(preparing), "capture help must stay above the preview");
		assert.ok(frame.current.querySelector("canvas"));
		assert.equal(screen.queryByRole("dialog"), null);
		page.behavior.setLanguage("fr");
		assert.equal(await screen.findByText("Préparation de l’aperçu…"), preparing);
		await user.keyboard("{Escape}");
		assert.equal(frame.current.querySelector("canvas"), null);
		assert.deepEqual(changes, [true, false]);
		await user.click(button);
		await user.click(await screen.findByRole("button", { name: "Annuler" }));
		assert.deepEqual(changes, [true, false, true, false]);
		assert.equal(frame.current.querySelector("canvas"), null);
		assert.equal(screen.getByRole("button", { name: "Sélectionner une zone" }), button);
		assert.ok(!button.hasAttribute("disabled"));
		const field = destination(frame.current);
		assert.equal(field?.textContent, "Draft");
		assert.deepEqual(files, []);
		// The SDK's transcript, unlike Vite, lacks a French dropFiles string.
		assert.deepEqual(
			page.errors.filter(
				(e) =>
					!(
						typeof e === "object" &&
						e !== null &&
						"kind" in e &&
						"namespace" in e &&
						"key" in e &&
						e.kind === "fallback" &&
						e.namespace === "pi.transcript" &&
						e.key === "dropFiles"
					),
			),
			[],
		);
	} finally {
		await page.close(context);
	}
});
