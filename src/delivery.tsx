import { Composer, type ComposerActions } from "@earendil-works/elanor-react";
import type { SessionId } from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import type { ComposerButtonProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { useCallback, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { destination } from "./capture.ts";
export type Destination = {
	empty: boolean;
	hasText: boolean;
	session: SessionId;
	conversation: ConversationKey;
	actions: ComposerActions;
	writable: boolean;
};
const composers = new WeakMap<Element, Destination>();
export function composerFor(field: HTMLElement | undefined) {
	return field?.isConnected ? composers.get(field) : undefined;
}
// Register Pi's native actions for this exact composer, not the last focused field.
export function DraftLink({ where }: ComposerButtonProps) {
	const actions = Composer.useActions();
	const { empty, disabled, readOnly } = Composer.useStatus();
	const hasText = Composer.useValue((value) => value.some((part) => typeof part === "string" && part.trim() !== ""));
	const marker = useRef<HTMLSpanElement>(null);
	const { session, conversation } = where;
	useLayoutEffect(() => {
		const field = marker.current?.closest("[data-composer-field]");
		if (!field || !session || !conversation) return;
		composers.set(field, { session, conversation, actions, empty, hasText, writable: !disabled && !readOnly });
		field.dispatchEvent(new Event("edikabe.vite.draft"));
		return () => {
			composers.delete(field);
			field.dispatchEvent(new Event("edikabe.vite.draft"));
		};
	}, [session, conversation, actions, disabled, readOnly, empty, hasText]);
	return <span hidden ref={marker} />;
}

// Only track the original destination. Reusing the same DOM field for another
// conversation while a selection is open must never redirect an image.
export type Recipient = { field: HTMLElement; target: Destination };
export function recipient(node: Element): Recipient | undefined {
	const field = destination(node);
	const target = composerFor(field);
	return field && target ? { field, target } : undefined;
}
function matches(current: Destination | undefined, expected: Destination | undefined) {
	return (
		current &&
		expected &&
		current.actions === expected.actions &&
		current.session === expected.session &&
		current.conversation === expected.conversation
	);
}
export function useRecipient(link: Recipient | undefined) {
	const field = link?.field;
	const subscribe = useCallback(
		(change: () => void) => {
			field?.addEventListener("edikabe.vite.draft", change);
			return () => field?.removeEventListener("edikabe.vite.draft", change);
		},
		[field],
	);
	const current = useSyncExternalStore(subscribe, () => composerFor(field));
	return matches(current, link?.target) ? current : undefined;
}

// A single synchronous edit and submission via Pi's composer. It waits for the
// upload, and keeps or restores the message if it cannot be delivered.
export function sendCapture(
	node: Element,
	field: HTMLElement | undefined,
	file: File,
	prompt: string,
	expected: ReturnType<typeof composerFor>,
) {
	const composer = composerFor(field);
	if (!field || destination(node) !== field || !composer?.writable || !matches(composer, expected)) return false;
	if (field.querySelector('[data-composer-chat-mode="on"], [data-upload="failed"], [data-upload="gone"]'))
		return false;
	const { actions } = composer;
	const before = actions.getValue();
	const ids = new Set(before.flatMap((part) => (typeof part === "string" ? [] : [part.id])));
	// Let Pi replace Stop with Send. A pending chat-mode decision can keep Send
	// disabled even when the editor is writable. Never click either button.
	flushSync(() => actions.attach([file]));
	const attached = actions
		.getValue()
		.some((part) => typeof part !== "string" && !ids.has(part.id) && part.label === file.name);
	if (!attached) return false;
	if (!matches(composerFor(field), expected) || destination(node) !== field) return false;
	if (
		field.querySelector(
			'[data-composer-send]:disabled, [data-composer-send][aria-disabled="true"], [data-composer-chat-mode="on"]',
		) ||
		(prompt && !actions.insert(prompt, { at: "end", space: true }))
	) {
		actions.undo();
		return false;
	}
	actions.submit();
	return true;
}
