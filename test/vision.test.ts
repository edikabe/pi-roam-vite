import assert from "node:assert/strict";
import { test } from "node:test";
import { BACKGROUND_CONTEXT as base, withAbortSignal, withTicks } from "@earendil-works/pi-roam/v1";
import { ModelProvider } from "@earendil-works/pi-roam/v1/providers";
import { ConversationChoice } from "@earendil-works/pi-roam/v1/sessions";
import {
	ids,
	owner,
	ROOT_CONVERSATION,
	TEST_MODEL_PROVIDER,
	testHarness,
	testServer,
} from "@earendil-works/pi-roam/v1/testing";
import { fauxAssistantMessage, fauxProvider } from "@earendil-works/pi-roam/v1/worker";
import { Suggestions } from "../src/suggestions.ts";
import { analyze, parseIdeas } from "../src/vision.ts";

const sample = [
	{ label: "Retirer cet arbre ?", prompt: "Retire cet arbre sans modifier le chemin." },
	{ label: "En ajouter ?", prompt: "Ajoute trois arbres similaires sur le côté." },
];

test("suggestions are short distinct prompts, never slash commands or malformed content", () => {
	assert.deepEqual(
		parseIdeas(
			`\`\`\`json\n${JSON.stringify([...sample, ...sample, { label: "unsafe", prompt: "/compact" }])}\n\`\`\``,
		),
		sample,
	);
	assert.deepEqual(parseIdeas("unexpected answer"), []);
	assert.deepEqual(parseIdeas('[{"label":"test", "prompt":"line\\nbreak"}]'), []);
});

test("Pi worker uses only the selected model, with no conversation turn or persisted screenshot", async () => {
	const ctx = withAbortSignal(AbortSignal.timeout(20000), base);
	const plugins = [process.cwd()];
	const server = await testServer({ plugins: [...plugins, TEST_MODEL_PROVIDER] }, ctx);
	let worker: Awaited<ReturnType<typeof testHarness>> | undefined;
	try {
		worker = await testHarness(server, { plugins, settings: "agent thing" }, ctx);
		const by = await owner(server, ctx);
		const dest = { session: worker.session, conversation: ROOT_CONVERSATION };
		const client = await server.client(by, ctx);
		const choice = await client.root(async (c) => (await c.get(ConversationChoice, dest)).model.value, ctx);
		assert.ok(choice);
		const request = {
			project: "Golf",
			profile: "dev",
			language: "fr" as const,
			targets: [{ kind: "arrow" as const, x: 50, y: 33 }],
			image: new Uint8Array([137, 80, 78, 71]),
			choice,
		};
		const harness = await worker.harness(ctx);
		const conversation = await harness.durable.root(ctx);
		const before = (await conversation.entries({}, 20, undefined, ctx)).items.length;
		worker.respond([fauxAssistantMessage(JSON.stringify(sample))]);
		await worker.host.root(
			async (c) => {
				const control = withTicks(await c.get(Suggestions, dest), "send");
				assert.ok(control);
				const wrong = await control.suggest({ ...request, choice: { ...choice, model: ids.model("another") } }, c);
				assert.equal(wrong.status, "unavailable");
				const response = await control.suggest(request, c);
				assert.deepEqual(response, { status: "ok", ideas: sample });
			},
			ctx,
			{ principal: by },
		);
		assert.equal((await conversation.entries({}, 20, undefined, ctx)).items.length, before);
		assert.deepEqual(worker.errors, []);
	} finally {
		await worker?.close(base);
		await server.close(base);
	}
});

test("a text-only model or cancelled request never receives the selected image", async () => {
	const provider = ids.thing("text", ModelProvider);
	const model = ids.model("plain");
	const faux = fauxProvider({ provider, models: [{ id: model, input: ["text"] }] });
	const request = {
		project: "Golf",
		profile: "dev",
		language: "en" as const,
		image: new Uint8Array([137, 80, 78, 71]),
		choice: { provider, model, thinking: "off" as const },
	};
	const source = { getModel: () => faux.getModel(), completeSimple: async () => assert.fail("should not send") };
	assert.equal((await analyze(source, request, new AbortController().signal, () => assert.fail())).status, "textOnly");
	assert.equal((await analyze(source, request, AbortSignal.abort(), () => assert.fail())).status, "unavailable");
});
