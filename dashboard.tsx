import { Button } from "@earendil-works/elanor-react";
import { ErrorLine, type ThingViewProps, useLinks, useMessages } from "@earendil-works/pi-roam/v1/web";
import { usePaneShown } from "@earendil-works/pi-roam/v1/web/layout";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Dashboard, InstanceRow } from "./contract.ts";
import { messages } from "./messages.ts";
import { usePanelAction } from "./panel-action.ts";
import { previewMode } from "./share.ts";

const line = { display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" } as const;
const keyOf = (row: InstanceRow) => `${row.thing}:${row.startedAt}`;
export function DashboardPage({ held }: ThingViewProps<typeof Dashboard>) {
	return held.can.control ? <ServerList control={held.can.control} /> : null;
}
type Controls = NonNullable<ThingViewProps<typeof Dashboard>["held"]["can"]["control"]>;
export function ServerList({ control }: { control: Controls }) {
	const { t, locale } = useMessages(messages);
	const [rows, setRows] = useState<InstanceRow[]>();
	const [confirm, setConfirm] = useState<InstanceRow[]>();
	const read = usePanelAction(control);
	const write = usePanelAction(control);
	const shown = usePaneShown();
	const revision = useRef(0);
	async function refresh() {
		const request = ++revision.current;
		const result = await read.overlap((ctx) => control.instances({}, ctx));
		if (request !== revision.current) return;
		if (result.kind === "done") setRows(result.value.servers);
		if (result.kind === "failed") {
			setRows(undefined);
			setConfirm(undefined);
		}
	}
	const poll = useEffectEvent(() => {
		if (!document.hidden && !read.pending && !write.pending) void refresh();
	});
	useEffect(() => {
		if (!shown) return;
		const initial = setTimeout(poll, 0);
		const timer = setInterval(poll, 3000);
		document.addEventListener("visibilitychange", poll);
		return () => {
			clearTimeout(initial);
			clearInterval(timer);
			document.removeEventListener("visibilitychange", poll);
		};
	}, [shown]);
	const active = rows ?? [];
	const targets = active.filter((r) => r.canControl);
	const current = confirm?.filter((row) => targets.some((r) => keyOf(row) === keyOf(r)));
	async function operate(items: InstanceRow[], restart: boolean) {
		setConfirm(undefined);
		await write.run(async (ctx) => {
			let failure: unknown;
			for (const { thing, startedAt } of items) {
				try {
					await control.operate({ thing, startedAt, restart }, ctx);
				} catch (e) {
					failure = e;
				}
			}
			if (failure) throw failure;
		});
		await refresh();
	}
	const count = (n: number) => n.toLocaleString(locale);
	return (
		<section lang={locale} style={{ display: "grid", gap: 12, alignContent: "start", minWidth: 0 }}>
			<header style={line}>
				<strong style={{ marginRight: "auto" }}>{t("active", count(active.length))}</strong>
				<Button disabled={read.pending || write.pending} onClick={() => void refresh()}>
					{t("refresh")}
				</Button>
				{targets.length > 0 && !current && (
					<Button disabled={write.pending} onClick={() => setConfirm(targets)}>
						{t("stopAll")}
					</Button>
				)}
			</header>
			{current && (
				<div
					role="alert"
					style={{ border: "1px solid #d88a46", borderRadius: 10, padding: 12, display: "grid", gap: 8 }}
				>
					<strong>{t("confirmAll", count(current.length))}</strong>
					{current.map((r) => (
						<span style={{ overflowWrap: "anywhere" }} key={keyOf(r)}>
							{r.folder} · :{new URL(r.url).port}
						</span>
					))}
					<div style={line}>
						<Button onClick={() => setConfirm(undefined)}>{t("cancel")}</Button>
						<Button disabled={!current.length || write.pending} onClick={() => void operate(current, false)}>
							{t("confirm")}
						</Button>
					</div>
				</div>
			)}
			<ErrorLine text={write.error ?? read.error} />
			{!rows && !read.error && <output>{t("scan")}</output>}
			{rows && !rows.length && <p>{t("noneRunning")}</p>}
			{active.map((row) => (
				<ServerCard
					key={keyOf(row)}
					row={row}
					busy={write.pending || !!current}
					run={(restart) => void operate([row], restart)}
				/>
			))}
		</section>
	);
}
function ServerCard({ row, busy, run }: { row: InstanceRow; busy: boolean; run: (restart: boolean) => void }) {
	const { t, locale } = useMessages(messages);
	const links = useLinks();
	const [qr, setQr] = useState(false);
	const local = previewMode(window.location.hostname, !!row.lanUrl) === "inline";
	const url = local ? row.url : row.lanUrl;
	const port = new URL(row.url).port;
	const minutes = Math.floor(Math.max(0, Date.now() - row.startedAt) / 60000);
	const format = (n: number, unit: string) =>
		new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "short" }).format(n);
	const duration =
		minutes < 60
			? format(minutes, "minute")
			: `${format(Math.floor(minutes / 60), "hour")} ${format(minutes % 60, "minute")}`;
	return (
		<article
			style={{
				display: "grid",
				gap: 8,
				minWidth: 0,
				padding: 14,
				border: "1px solid #8885",
				borderRadius: 12,
				overflowWrap: "anywhere",
			}}
		>
			<div style={line}>
				<span style={{ color: "#18ae88" }} aria-hidden="true">
					●
				</span>
				<strong style={{ flex: 1 }}>{row.folder.split("/").filter(Boolean).pop()}</strong>
				<code>:{port}</code>
			</div>
			<small>{row.folder}</small>
			<div style={line}>
				<code>{row.script ? `npm run ${row.script}` : t("direct")}</code>
				<span>{row.lanUrl ? t("network") : t("localOnlyLabel")}</span>
				<small>{t("since", duration)}</small>
			</div>
			{url && (
				<a href={url} target="_blank" rel="noopener noreferrer">
					{url} ↗
				</a>
			)}
			<div style={line}>
				<a href={links.href({ kind: "thing", workspace: row.workspace, thing: row.thing })}>{t("openPanel")}</a>
				{row.lanUrl && <Button onClick={() => setQr(!qr)}>{qr ? t("hideQr") : t("qr")}</Button>}
				{row.canControl && (
					<>
						<Button disabled={busy} onClick={() => run(true)}>
							{t("restart")}
						</Button>
						<Button disabled={busy} onClick={() => run(false)}>
							{t("stop")}
						</Button>
					</>
				)}
			</div>
			{qr && row.lanUrl && (
				<div style={line}>
					<QRCodeSVG value={row.lanUrl} size={160} marginSize={4} title={t("networkQr")} />
					<a href={row.lanUrl} target="_blank" rel="noopener noreferrer">
						{row.lanUrl} ↗
					</a>
				</div>
			)}
		</article>
	);
}
