import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { test } from "node:test";
import { callerKeyOf, BACKGROUND_CONTEXT as ctx, sessionOf, until, withTicks } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { MyPreferences } from "@earendil-works/pi-roam/v1/preferences";
import { SessionAccess } from "@earendil-works/pi-roam/v1/server";
import { AgentKind, SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	BROWSER_SKIP,
	ids,
	openPage,
	owner,
	TEST_MODEL_PROVIDER,
	testModelProvider,
	thingsStore,
	within,
} from "@earendil-works/pi-roam/v1/testing";
import { Server } from "../src/contract.ts";

const prism = process.env.VITE_PRISM;

test(
	"Cross-session links use the owner folder and clear the route on a same-port worktree switch",
	{ skip: BROWSER_SKIP },
	async () => {
		const page = await openPage(
			{
				plugins: [...(prism ? [prism] : []), TEST_MODEL_PROVIDER, process.cwd()],
				viewport: { width: 1700, height: 950, phone: false },
				as: owner,
			},
			ctx,
		);
		const { server, browser: b } = page;
		try {
			const store = await thingsStore(server.host, ctx);
			const by = { kind: "person" as const, person: page.as.person };
			const client = await server.client(page.as, ctx);
			const folder = join(server.home, "shop");
			await mkdir(folder);
			const dev = join(folder, ".worktrees", "shop");
			const git = (...args: string[]) =>
				execFileSync("git", args, {
					cwd: folder,
					env: { PATH: process.env.PATH, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" },
				});
			await writeFile(join(folder, ".gitignore"), "/.worktrees/\nnode_modules/\n");
			git("init", "-q", "-b", "main");
			git("add", ".gitignore");
			git("-c", "user.name=Edikabe", "-c", "user.email=test@example.invalid", "commit", "-qm", "Shop");
			git("check-ignore", "-v", ".worktrees/shop/");
			git("worktree", "add", "-qb", "feat/shop", dev);
			for (const dir of [folder, dev]) {
				await symlink(join(process.cwd(), "node_modules"), join(dir, "node_modules"));
				await writeFile(join(dir, "vite.config.js"), "export default {}");
			}
			await writeFile(
				join(dev, "index.html"),
				`<title>Worktree</title><script>parent.postMessage('dev:'+location.href, ${JSON.stringify(page.origin)})</script>`,
			);
			await writeFile(
				join(folder, "index.html"),
				`<title>Shop</title><script>parent.postMessage(location.href, ${JSON.stringify(page.origin)})</script>`,
			);
			const project = await store.makeWorkspace(
				{ workspace: store.pi, kind: Project.name, name: "Shop", by, input: { folder } },
				ctx,
			);
			const workspace = await store.makeWorkspace(
				{ workspace: project, kind: SessionWorkspace.name, name: "Server", by, input: {} },
				ctx,
			);
			const thing = await store.make(
				{
					workspace,
					kind: Server.name,
					name: "Shop Vite",
					by,
					input: { follow: true, config: { folder, lan: false, port: 5191 } },
				},
				ctx,
			);
			const move = (place: typeof workspace, dest: string, explicit = false) =>
				client.root(async (c) => {
					const access = await c.get(SessionAccess, { session: sessionOf(place), callerKey: callerKeyOf(by) });
					assert.ok(access.answer.value);
					const agent = withTicks(
						await c.get(AgentKind.contract, { workspace: place, thing: access.answer.value.agentThing }),
						"configure",
					);
					assert.ok(agent);
					assert.ok(agent.location.value);
					const location = { machine: agent.location.value.machine, folder: dest };
					await agent.moveLocation(
						{ location, ...(explicit && agent.main.value ? { conversation: agent.main.value } : {}) },
						c,
					);
					await until(agent.location, (v) => v?.folder === dest, within("folder", c));
				}, ctx);
			const ownerTarget = () =>
				client.root(async (c) => {
					const panel = withTicks(await c.get(Server.contract, { workspace, thing }), "control");
					assert.ok(panel);
					return panel.target({}, c);
				}, ctx);
			const initial = await ownerTarget();
			assert.equal(initial.session, folder);
			assert.ok(initial.auto);
			const origin = await client.root(async (c) => {
				const panel = withTicks(await c.get(Server.contract, { workspace, thing }), "control");
				assert.ok(panel);
				await panel.start(c);
				const live = await until(
					panel.status,
					(v) => v.phase === "running" || v.phase === "error",
					within("Vite", c),
				);
				assert.equal(live.phase, "running", live.detail);
				return new URL(live.url).origin;
			}, ctx);
			const deep = `${origin}/produits/42?tri=prix#avis`;
			const provider = await testModelProvider(
				server,
				{ workspace: store.pi, by: page.as, script: [`[**Details**](${deep}) · [Home](${origin}/)`] },
				ctx,
			);
			const session = await store.makeWorkspace(
				{
					workspace: project,
					kind: SessionWorkspace.name,
					name: "Links",
					by,
					input: { model: { provider, model: ids.model("faux-1"), thinking: "off" } },
				},
				ctx,
			);
			await move(session, dev);
			const lang = (value: string) =>
				client.root(
					async (c) => (await c.get(MyPreferences, { key: "pi.chrome.language" })).set({ version: 1, value }, c),
					ctx,
				);
			await lang("fr");
			await page.open(
				`/w/${store.pi}/${project}/${session}?app=pi.coding.app${prism ? "&modal=pi.chrome.me/prism" : ""}`,
			);
			if (prism) {
				await b.settled("[data-prism-enable]");
				await b.click("[data-prism-enable]");
				await b.click('[data-prism-section="workspace"]');
				await b.click("[data-prism-island-enable]");
				await b.click("[data-me-close]");
				await b.wait("document.querySelector('[data-prism-compose]')");
			}
			await b.type("[data-message]", "Show the links");
			await b.enter();
			const link = "[data-transcript-markdown] a strong";
			await b.wait("document.querySelector('[data-transcript-answer-foot]')");
			await b.settled(link);
			// Check the page Vite actually served, not just the value assigned to iframe.src.
			await b.evaluate(`window.addEventListener("message", e=>{
				if(e.origin===${JSON.stringify(origin)} && e.source===document.querySelector('[data-preview=true] iframe')?.contentWindow)
					window.lastShopPage=e.data;
			})`);
			await b.click(link);
			await b.wait("document.querySelector('[data-prism-web], [data-preview=true] iframe')");
			const check = async (url: string) => {
				assert.equal(
					await b.evaluate("document.querySelectorAll('[data-prism-web]').length"),
					0,
					"unexpected Web pane",
				);
				await b.wait(`document.querySelector('[data-preview=true] iframe')?.src===${JSON.stringify(url)}`);
				assert.equal(await b.evaluate("document.querySelectorAll('iframe').length"), 1);
				assert.equal(await b.evaluate("location.href.includes('tri=prix')"), false);
			};
			const button = (label: string) =>
				`[...document.querySelectorAll("button:enabled")].find(el=>el.innerText.trim()===${JSON.stringify(label)} && el.getClientRects().length)`;
			const press = async (label: string) => {
				await b.wait(button(label));
				await b.evaluate(`${button(label)}.click()`);
			};
			await check(deep);
			await b.wait(`window.lastShopPage===${JSON.stringify(deep)}`);
			await b.wait(button("Retour à la page de départ"));
			await lang("en");
			await b.wait("document.querySelector('iframe[title*=preview]')");
			await check(deep);
			await press("Refresh");
			await check(deep);
			await press("Back to start page");
			await check(`${origin}/`);
			await press("Servers");
			await b.wait("document.querySelector('[data-preview=false] article')");
			await b.click(link);
			await check(deep);
			await b.click("[data-transcript-markdown] a:last-child");
			await check(`${origin}/`);
			await b.click(link);
			await check(deep);
			const before = await ownerTarget();
			assert.equal(before.folder, folder);
			assert.equal(before.session, folder);
			await move(workspace, dev);
			await b.wait(button("Stop and switch folder"));
			await check(deep);
			const conflict = await ownerTarget();
			assert.equal(conflict.startedAt, before.startedAt);
			assert.equal(conflict.folder, folder);
			assert.equal(conflict.session, dev);
			await press("Stop and switch folder");
			await b.wait(button("Start Vite"));
			// A stopped server no longer claims the click. Cancel it at the anchor before any browser navigation.
			assert.equal(
				await b.evaluate(`(()=>{
				const node=document.querySelector('${link}');
				let taken;
				node.addEventListener('click',e=>{taken=e.defaultPrevented;e.preventDefault()},{once:true});
				node.click();
				return taken;
			})()`),
				false,
			);
			await b.wait(
				`document.querySelector("[name=folder]")?.value===${JSON.stringify(dev)} && document.body.innerText.includes("feat/shop")`,
			);
			await b.settled("[data-live=false] button[type=submit]:enabled");
			await press("Start Vite");
			const again = await client.root(async (c) => {
				const panel = withTicks(await c.get(Server.contract, { workspace, thing }), "read");
				assert.ok(panel);
				const live = await until(panel.status, (v) => v.phase === "running", within("Vite again", c));
				return new URL(live.url).href;
			}, ctx);
			assert.equal(again, `${origin}/`);
			await check(again);
			await b.wait(`window.lastShopPage===${JSON.stringify(`dev:${again}`)}`);
			const after = await ownerTarget();
			assert.equal(after.folder, dev);
			assert.equal(after.branch, "feat/shop");
			assert.notEqual(after.startedAt, before.startedAt);
			// No focus event, navigation or target RPC from the test while waiting for the UI.
			const field = async (path: string) =>
				b.wait(`document.querySelector('[name=folder]')?.value===${JSON.stringify(path)}`);
			const reopen = async () => {
				await page.open(`/w/${store.pi}/${project}/${workspace}/t/${thing}?view=edikabe.vite.preview`);
			};
			await press("Stop");
			await field(dev);
			await b.wait(button("Keep this folder"));
			await move(workspace, folder);
			await field(folder);
			await b.wait(button("Keep this folder"));
			await press("Keep this folder");
			await b.wait(button("Follow session folder"));
			await move(workspace, dev);
			await field(folder);
			await reopen();
			await b.wait(button("Follow session folder"));
			await field(folder);
			await press("Follow session folder");
			await field(dev);
			await b.wait(button("Keep this folder"));
			await page.open(`/w/${store.pi}/${project}/${session}?app=pi.coding.app`);
			await b.wait("document.querySelector('[data-message]')");
			await move(workspace, folder);
			await reopen();
			await field(folder);
			await b.wait(button("Keep this folder"));
			await move(workspace, dev, true);
			await field(dev);
			await b.wait(button("Keep this folder"));
			assert.equal(
				(await store.placesIn(session, ctx)).some((row) => row.kind === Server.name),
				false,
			);
			assert.deepEqual(b.errors, []);
			assert.deepEqual(server.errors, []);
		} finally {
			await page.close(ctx);
		}
	},
);
