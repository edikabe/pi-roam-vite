import assert from "node:assert/strict";
import { test } from "node:test";
import { createLanguage, isChordError } from "@earendil-works/pi-roam/v1";
import { denied, english, invalidRequest, messages, statusText } from "../src/messages.ts";
import { Runner } from "../src/runner.ts";

function language(locale: string) {
	return createLanguage(locale, { catalogs: new Map(), own: new Map(), locales: [] }, (report) => {
		if (report.kind !== "fallback") assert.fail(report.kind);
	});
}

const french = messages.in(language("fr"));

test("catalogs cover the same keys, with English first and no empty text", () => {
	const catalogs = messages.translations;
	assert.deepEqual(
		catalogs.map((catalog) => catalog.locale),
		["en", "fr"],
	);
	assert.deepEqual(Object.keys(catalogs[0].messages).sort(), Object.keys(catalogs[1].messages).sort());
	for (const [key, text] of Object.entries(catalogs[0].messages)) {
		const translated = Object.entries(catalogs[1].messages).find(([name]) => name === key)?.[1];
		assert.equal(typeof translated, typeof text, key);
		if (typeof text === "function" && typeof translated === "function")
			assert.equal(translated.length, text.length, key);
	}
	for (const { messages } of catalogs) {
		for (const [key, text] of Object.entries(messages)) {
			if (typeof text === "string") assert.ok(text.trim(), key);
		}
	}
});

test("a reader changing language gets localized actions, accessibility and clipboard feedback", () => {
	let current = language("fr-CA");
	const t = messages.reading(() => current);
	const name = "Démo <Vite> 2";
	assert.equal(t("start"), "Démarrer Vite");
	assert.equal(t("arrow"), "Flèche");
	assert.equal(t("addToDraft"), "Ajouter au brouillon");
	assert.equal(t("frameTitle", name), `${name} · Aperçu Vite`);
	assert.equal(t("copied"), "Lien copié");
	assert.equal(t("networkPicker"), "Réseau à partager");
	current = language("en");
	assert.equal(t("arrow"), "Arrow");
	assert.equal(t("addToDraft"), "Add to draft");
	assert.equal(t("start"), "Start Vite");
	assert.equal(t("frameTitle", name), `${name} · Vite preview`);
	assert.equal(t("copied"), "Link copied");
	assert.equal(t("networkPicker"), "Network to share on");
	current = language("de");
	assert.equal(t("start"), "Start Vite");
});

test("one shared runner failure renders separately for each viewer without exposing project data", async () => {
	const runner = new Runner();
	await runner.run("start", { folder: "", script: "dev:private", port: 0, lan: false }, []);
	const { phase, detail } = runner.status;
	assert.equal(statusText(english, phase), "Error");
	assert.equal(statusText(french, phase), "Erreur");
	assert.equal(statusText(english, detail), "Script missing or unsupported. Choose a Vite command in the panel.");
	assert.equal(
		statusText(french, detail),
		"Script absent ou incompatible. Choisis une commande Vite dans le panneau.",
	);
	for (const raw of ["", "toString", "Vite: external text"]) assert.equal(statusText(french, raw), raw);
});

test("action refusals carry native message data for people and an English reason for agents", async () => {
	const runner = new Runner();
	runner.busy = true;
	await assert.rejects(runner.run("stop", { folder: "", port: 0, lan: false }, []), (error) => {
		assert.ok(isChordError(error, "invalid"));
		assert.equal(error.message, "An operation is already in progress.");
		const message = messages.message("busy");
		assert.deepEqual(error.details, { message });
		assert.equal(french.render(message), "Une opération est déjà en cours.");
		return true;
	});
	assert.deepEqual(denied("deviceRequired").details, { message: messages.message("deviceRequired") });
	assert.deepEqual(invalidRequest("invalidPort").details, { message: messages.message("invalidPort") });
});
