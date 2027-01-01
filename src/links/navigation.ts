import type { ThingId } from "@earendil-works/pi-roam/v1";
import { type SessionSide, useSessionSide } from "@earendil-works/pi-roam/v1/web/transcript";
import { useSyncExternalStore } from "react";
import type { Destination, Panel } from "./target.ts";

// side.open takes only the thing id. Deliver the page to an already mounted
// preview or its next mount, without putting the query in Pi's history or storage.
class Navigation {
	private readonly visits = new Map<ThingId, Destination>();
	private readonly listeners = new Set<() => void>();
	subscribe = (listen: () => void) => {
		this.listeners.add(listen);
		return () => this.listeners.delete(listen);
	};
	get(thing: ThingId) {
		return this.visits.get(thing);
	}
	visit(target: Destination) {
		this.visits.set(target.thing, target);
		for (const listen of this.listeners) listen();
	}
	reset(thing: ThingId) {
		if (this.visits.delete(thing)) for (const listen of this.listeners) listen();
	}
	reconcile(panels: readonly Panel[]) {
		for (const [thing, { launch }] of this.visits) {
			if (!panels.some((p) => p.thing === thing && p.status.phase === "running" && p.status.url === launch))
				this.reset(thing);
		}
	}
}

const areas = new WeakMap<SessionSide, Navigation>();
export function navigation(side: SessionSide) {
	let current = areas.get(side);
	if (!current) {
		current = new Navigation();
		areas.set(side, current);
	}
	return current;
}

const outside = () => () => {};
export function useLinkedPage(thing: ThingId, launch: string) {
	const side = useSessionSide();
	const current = side && navigation(side);
	const visit = useSyncExternalStore(current?.subscribe ?? outside, () => current?.get(thing));
	return { visit: visit?.launch === launch ? visit : undefined, reset: () => current?.reset(thing) };
}
