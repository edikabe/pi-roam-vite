import {
	ArrowUpwardIcon,
	ComputerIcon,
	ErrorLine,
	LanIcon,
	OpenInNewIcon,
	RefreshIcon,
	RestartAltIcon,
	StopCircleIcon,
	type ThingViewProps,
	useLinks,
	useMessages,
} from "@earendil-works/pi-roam/v1/web";
import { usePaneShown } from "@earendil-works/pi-roam/v1/web/layout";
import { QRCodeSVG } from "qrcode.react";
import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from "react";
import type { Dashboard, InstanceRow } from "./contract.ts";
import { messages } from "./messages.ts";
import styles from "./panel.module.css";
import { usePanelAction } from "./panel-action.ts";
import { ProjectLink } from "./project-link.tsx";
import { previewMode } from "./share.ts";
import { Action, Brand } from "./ui.tsx";

const keyOf = (row: InstanceRow) => `${row.thing}:${row.startedAt}`;
export function DashboardPage({ held }: ThingViewProps<typeof Dashboard>) {
	return held.can.control ? <ServerList control={held.can.control} /> : null;
}
type Controls = NonNullable<ThingViewProps<typeof Dashboard>["held"]["can"]["control"]>;
export function ServerList({ control, back }: { control: Controls; back?: ReactNode }) {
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
		<section lang={locale} className={styles.board}>
			{back && <div>{back}</div>}
			<header className={styles.header}>
				<div className={styles.identity}>
					<Brand />
					<strong>{t("active", count(active.length))}</strong>
				</div>
				<div className={styles.row}>
					<Action
						iconStart={<RefreshIcon />}
						disabled={read.pending || write.pending}
						onClick={() => void refresh()}
					>
						{t("refresh")}
					</Action>
					{targets.length > 0 && !current && (
						<Action
							iconStart={<StopCircleIcon />}
							tone="danger"
							disabled={write.pending}
							onClick={() => setConfirm(targets)}
						>
							{t("stopAll")}
						</Action>
					)}
				</div>
			</header>
			{current && (
				<div role="alert" className={styles.confirm}>
					<strong>{t("confirmAll", count(current.length))}</strong>
					{current.map((r) => (
						<code key={keyOf(r)}>
							{r.folder} · :{new URL(r.url).port}
						</code>
					))}
					<div className={styles.row}>
						<Action onClick={() => setConfirm(undefined)}>{t("cancel")}</Action>
						<Action
							tone="danger"
							iconStart={<StopCircleIcon />}
							disabled={!current.length || write.pending}
							onClick={() => void operate(current, false)}
						>
							{t("confirm")}
						</Action>
					</div>
				</div>
			)}
			<ErrorLine text={write.error ?? read.error} />
			{!rows && !read.error && <output>{t("scan")}</output>}
			{rows && !rows.length && (
				<p className={styles.empty}>
					<ComputerIcon />
					{t("noneRunning")}
				</p>
			)}
			<div className={styles.cards}>
				{active.map((row) => (
					<ServerCard
						key={keyOf(row)}
						row={row}
						busy={write.pending || !!current}
						run={(restart) => void operate([row], restart)}
					/>
				))}
			</div>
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
		<article className={styles.card}>
			<div className={styles.row}>
				<strong>{row.folder.split("/").filter(Boolean).pop()}</strong>
				<code className={styles.status} data-phase="running">
					:{port}
				</code>
			</div>
			<small>{row.folder}</small>
			<div className={styles.meta}>
				<code>{row.script ? `npm run ${row.script}` : t("direct")}</code>
				<span>
					{row.lanUrl ? <LanIcon /> : <ComputerIcon />}
					{row.lanUrl ? t("network") : t("localOnlyLabel")}
				</span>
				<span>{t("since", duration)}</span>
			</div>
			{url && <ProjectLink workspace={row.workspace} thing={row.thing} url={url} />}
			{qr && row.lanUrl && (
				<div className={styles.lan}>
					<QRCodeSVG value={row.lanUrl} size={160} marginSize={4} title={t("networkQr")} />
					<a
						data-prism-external=""
						className={styles.address}
						href={row.lanUrl}
						target="_blank"
						rel="noopener noreferrer"
					>
						{row.lanUrl}
						<OpenInNewIcon />
					</a>
				</div>
			)}
			<div className={styles.actions}>
				<a className={styles.open} href={links.href({ kind: "thing", workspace: row.workspace, thing: row.thing })}>
					{t("openPanel")}
					<ArrowUpwardIcon />
				</a>
				{row.lanUrl && (
					<Action aria-expanded={qr} onClick={() => setQr(!qr)}>
						{qr ? t("hideQr") : t("qr")}
					</Action>
				)}
				{row.canControl && (
					<>
						<Action iconStart={<RestartAltIcon />} disabled={busy} onClick={() => run(true)}>
							{t("restart")}
						</Action>
						<Action iconStart={<StopCircleIcon />} disabled={busy} tone="danger" onClick={() => run(false)}>
							{t("stop")}
						</Action>
					</>
				)}
			</div>
		</article>
	);
}
