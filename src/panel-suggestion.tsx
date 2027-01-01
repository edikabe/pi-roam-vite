import { IconButton, Tooltip } from "@earendil-works/elanor-react";
import { mayMake, type SessionId, type ThingId, withAbortSignal } from "@earendil-works/pi-roam/v1";
import { ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import type { ConversationKey, Location } from "@earendil-works/pi-roam/v1/harness";
import {
	BoltIcon,
	ErrorLine,
	useAction,
	useHeld,
	useMakeIn,
	useMessages,
	useThings,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { useConversationLocation } from "@earendil-works/pi-roam/v1/web/sessions";
import { type ComposerButtonProps, type SessionSide, useSessionSide } from "@earendil-works/pi-roam/v1/web/transcript";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { empty, Server } from "./contract.ts";
import { Discovery } from "./discovery.ts";
import { messages } from "./messages.ts";
import styles from "./panel-suggestion.module.css";

type Place = { session: SessionId; side: SessionSide };

export function PanelSuggestion({ where }: ComposerButtonProps) {
	const side = useSessionSide();
	if (!side || !where.session || !where.conversation) return null;
	return <SessionFolder session={where.session} conversation={where.conversation} side={side} />;
}

function SessionFolder({ session, conversation, side }: Place & { conversation: ConversationKey }) {
	const main = useConversationLocation(session, undefined);
	const devices = useThings(session, { kind: ThisDevice });
	const place = useWorkspace(session, ["makes", "activity"]);
	const answeredAt = place.kind === "ready" ? place.held.data.activity.summary?.answeredAt : undefined;
	const allowed = place.kind === "ready" && mayMake(place.held.data.makes, Server);
	if (
		main.kind !== "ready" ||
		main.key !== conversation ||
		!main.chosen ||
		devices.kind !== "ready" ||
		!devices.rows.some((row) => row.thing === main.chosen?.machine && row.available && row.ticks.includes("use"))
	)
		return null;
	const location = main.chosen;
	const id = JSON.stringify([session, location.machine, location.folder]);
	return (
		<Offer
			key={id}
			canAdd={allowed}
			session={session}
			side={side}
			location={location}
			answeredAt={typeof answeredAt === "number" ? answeredAt : 0}
		/>
	);
}

// Re-check after a reply too: the agent may just have created a Vite app in an empty session.
function useViteProject(session: SessionId, location: Location, enabled: boolean, answeredAt: number) {
	const hold = useHeld(Discovery, enabled ? { session } : undefined, []);
	const probe = hold.kind === "ready" ? hold.held.plain : undefined;
	const { overlap } = useAction(probe);
	const [detectedAt, setDetectedAt] = useState<number>();
	useEffect(() => {
		if (!probe) return;
		const controller = new AbortController();
		const { signal } = controller;
		void overlap((ctx) => probe.detect(location, withAbortSignal(signal, ctx))).then((result) => {
			if (!signal.aborted) setDetectedAt(result.kind === "done" && result.value ? answeredAt : undefined);
		});
		return () => controller.abort();
	}, [probe, location, answeredAt, overlap]);
	return !!probe && detectedAt === answeredAt;
}

function Offer({
	session,
	side,
	canAdd,
	location,
	answeredAt,
}: Place & { canAdd: boolean; location: Location; answeredAt: number }) {
	const { t } = useMessages(messages);
	const panels = useThings(session, { kind: Server, from: "here" });
	const rows = panels.kind === "ready" ? panels.rows : undefined;
	const panel = rows?.find((row) => row.available && !row.hidden && row.ticks.includes("read"));
	// The creation reply and the session list can arrive in either order. Never offer a second creation in between.
	const [created, setCreated] = useState<ThingId>();
	const listed = !!rows?.length;
	useEffect(() => {
		if (listed && created) setCreated(undefined);
	}, [listed, created]);
	const target = listed ? panel?.thing : created;
	const eligible = !!rows && !listed && !target && canAdd;
	const found = useViteProject(session, location, eligible, answeredAt);
	const makeIn = useMakeIn();
	const action = useAction();
	// The panel list may change before makeIn settles. Only navigate if this session and folder are still shown.
	const shown = useRef(false);
	useLayoutEffect(() => {
		shown.current = true;
		return () => {
			shown.current = false;
		};
	}, []);
	if (!rows || (!target && !(eligible && found))) return null;
	const { machine, folder } = location;
	const project = folder.split("/").filter(Boolean).pop();
	const open = async () => {
		if (target) {
			side.open(target);
			return;
		}
		const result = await action.run((ctx) =>
			makeIn(
				session,
				Server,
				{
					name: project ? `${project} · Vite` : "Vite",
					input: { machine, follow: true, config: { ...empty, folder } },
				},
				ctx,
			),
		);
		if (result.kind !== "done" || !shown.current) return;
		setCreated(result.value.thing);
		side.open(result.value.thing);
	};
	const label = target ? t("openVitePanel") : t("addPanel");
	return (
		<>
			<ErrorLine text={target ? undefined : action.error} />
			<Tooltip.Root>
				<Tooltip.Trigger
					render={
						<IconButton
							className={styles.shortcut}
							type="button"
							hierarchy="tertiary"
							density="default"
							aria-label={label}
							aria-description={target ? panel?.name : t("projectDetected", folder)}
							aria-busy={action.pending}
							disabled={action.pending}
							onClick={open}
						>
							<BoltIcon />
						</IconButton>
					}
				/>
				<Tooltip.Portal>
					<Tooltip.Positioner side="top">
						<Tooltip.Popup>{label}</Tooltip.Popup>
					</Tooltip.Positioner>
				</Tooltip.Portal>
			</Tooltip.Root>
		</>
	);
}
