import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import {
	AppsIcon,
	ArrowBackIcon,
	BoltIcon,
	ComputerIcon,
	ErrorIcon,
	ErrorLine,
	FolderOpenIcon,
	InfoIcon,
	LanIcon,
	LinkIcon,
	MonitoringIcon,
	OpenInNewIcon,
	RefreshIcon,
	RestartAltIcon,
	SettingsEthernetIcon,
	StopCircleIcon,
	TerminalIcon,
	type ThingViewProps,
	thingPage,
	useMessages,
} from "@earendil-works/pi-roam/v1/web";
import { composerPart } from "@earendil-works/pi-roam/v1/web/transcript";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Dashboard, Overview, Preview, ports, Server } from "./contract.ts";
import { DashboardPage, ServerList } from "./dashboard.tsx";
import { DraftLink } from "./delivery.tsx";
import { messages, statusText } from "./messages.ts";
import styles from "./panel.module.css";
import { usePanelAction } from "./panel-action.ts";
import { vite } from "./plugin.ts";
import { Capture } from "./selection.tsx";
import { liveLink, preferred, previewMode } from "./share.ts";
import { Action, Brand, Field, Toggle } from "./ui.tsx";
export default defineFacet((_host, self) => {
	composerPart(self, { slot: "controls", part: vite.id("draft-link"), component: DraftLink });
	thingPage(self, Server, {
		title: messages.message("title"),
		icon: MonitoringIcon,
		views: [
			{ id: Preview, title: messages.message("view"), area: "main", component: Screen, read: ["status", "config"] },
		],
	});
	thingPage(self, Dashboard, {
		title: messages.message("dashboard"),
		icon: MonitoringIcon,
		views: [{ id: Overview, title: messages.message("servers"), area: "main", component: DashboardPage, read: [] }],
	});
	self.contribute(Translations, messages.translations);
});

function Screen({ held }: ThingViewProps<typeof Server, ["status", "config"]>) {
	const { t, locale } = useMessages(messages);
	const { phase, url, lanUrl, detail } = held.data.status;
	const config = held.data.config;
	const name = config.folder.split("/").filter(Boolean).pop() || "Vite";
	const control = held.can.control;
	const action = usePanelAction(held);
	const frame = useRef<HTMLDivElement>(null);

	const [folderDraft, setFolderDraft] = useState<string>();
	const folder = folderDraft ?? config.folder;
	const [selected, selectScript] = useState<string>();
	const [catalog, setCatalog] = useState<{
		folder: string;
		scripts: { name: string; path: string; supported: boolean }[];
	}>();
	useEffect(() => {
		if (phase === "running") {
			setFolderDraft(undefined);
			selectScript(undefined);
			setCatalog(undefined);
		}
	}, [phase]);
	const lookup = usePanelAction(held);
	const query = useEffectEvent((folder: string) =>
		control ? lookup.overlap((ctx) => control.scripts({ folder }, ctx)) : undefined,
	);
	const canQuery = Boolean(control);
	const stopped = phase === "idle" || phase === "error";
	useEffect(() => {
		if (!canQuery || !stopped || !folder.startsWith("/")) return;
		let current = true;
		const timer = setTimeout(async () => {
			const result = await query(folder);
			if (current && result?.kind === "done") setCatalog({ folder, scripts: result.value.scripts });
		}, 150);
		return () => {
			current = false;
			clearTimeout(timer);
		};
	}, [canQuery, folder, stopped]);
	const scripts = catalog?.folder === folder ? catalog.scripts : [];
	const script =
		selected ??
		(folder === config.folder ? config.script : undefined) ??
		(scripts.some((s) => s.name === "dev" && s.supported) ? "dev" : "");
	const waiting = folder.startsWith("/") && catalog?.folder !== folder && !lookup.error;
	const missing = script && !scripts.some((s) => s.name === script && s.supported);

	const [draft, setDraft] = useState<string>();
	const [choices, setChoices] = useState<{ name: string; id: string; address: string }[] | null>(null);
	const liveBinding = config.binding ?? "";
	const binding = phase === "running" ? liveBinding : (draft ?? liveBinding);
	const shared = liveLink(config.binding, lanUrl);
	function changeNetwork(id: string) {
		if (!control) return;
		setChoices(null);
		if (phase === "running") action.run((ctx) => control.share({ binding: id }, ctx));
		else setDraft(id);
	}
	async function toggle(checked: boolean) {
		if (!control) return;
		if (!checked) {
			changeNetwork("");
			return;
		}
		const answer = await action.overlap((ctx) => control.networks({}, ctx));
		if (answer.kind !== "done") return;
		const rows = answer.value.interfaces;
		const best = preferred(rows);
		if (best) changeNetwork(best);
		else setChoices(rows);
	}
	const [useLocal, setUseLocal] = useState(false);
	const mode = previewMode(window.location.hostname, shared);
	const inline = useLocal || mode === "inline";
	const [revision, reload] = useState(0);
	const live = phase === "running";
	const [overview, setOverview] = useState(false);

	const sharing = Boolean(binding) || choices !== null;
	const network = control && (
		<Toggle
			label={t("share")}
			help={t("shareWarning")}
			icon={<LanIcon />}
			wide={!live}
			checked={sharing}
			disabled={action.pending}
			onChange={(checked) => void toggle(checked)}
		/>
	);
	const interfaces =
		choices &&
		(choices.length ? (
			<Field label={t("networkPicker")} icon={<LanIcon />} select>
				<select defaultValue="" onChange={(e) => changeNetwork(e.target.value)}>
					<option value="" disabled>
						{t("chooseInterface")}
					</option>
					{choices.map((n) => (
						<option key={n.id} value={n.id}>
							{n.name} · {n.address}
						</option>
					))}
				</select>
			</Field>
		) : (
			<small className={styles.warning}>{t("noAddresses")}</small>
		));
	const showServers = overview && !!control;
	return (
		<div className={styles.panel} lang={locale ?? "en"}>
			{showServers && (
				<ServerList
					control={control}
					back={
						<Action tone="quiet" iconStart={<ArrowBackIcon />} onClick={() => setOverview(false)}>
							{t("back")}
						</Action>
					}
				/>
			)}
			<div className={styles.screen} data-live={live} hidden={showServers}>
				<header className={styles.header}>
					<div className={styles.identity}>
						<Brand />
						<div className={styles.name}>
							<div className={styles.row}>
								<strong title={config.folder}>{name}</strong>
								<output className={styles.status} data-phase={phase}>
									{statusText(t, phase)}
								</output>
							</div>
							{live && config.script && <code className={styles.command}>npm run {config.script}</code>}
						</div>
					</div>
					<div className={styles.row}>
						{control && (
							<Action iconStart={<AppsIcon />} onClick={() => setOverview(true)}>
								{t("servers")}
							</Action>
						)}
						{control && live && (
							<>
								<Action
									iconStart={<RestartAltIcon />}
									pending={action.pending}
									onClick={() => action.run((ctx) => control.restart(ctx))}
								>
									{t("restart")}
								</Action>
								<Action
									tone="danger"
									iconStart={<StopCircleIcon />}
									pending={action.pending}
									onClick={() => {
										setChoices(null);
										setDraft(undefined);
										action.run((ctx) => control.stop(ctx));
									}}
								>
									{t("stop")}
								</Action>
							</>
						)}
					</div>
				</header>
				<ErrorLine text={action.error ?? lookup.error} />
				{detail && (
					<div role="alert" className={styles.alert}>
						<ErrorIcon />
						{statusText(t, detail)}
					</div>
				)}
				{control && stopped && (
					<form
						className={styles.form}
						key={JSON.stringify(config)}
						onSubmit={(e) => {
							e.preventDefault();
							if (action.pending || waiting || missing || choices !== null) return;
							const data = new window.FormData(e.currentTarget);
							setChoices(null);
							setDraft(undefined);
							action.run((ctx) =>
								control.launch(
									{
										folder: String(data.get("folder")).trim(),
										script,
										port: Number(data.get("port")),
										lan: Boolean(binding),
										...(binding ? { binding } : {}),
									},
									ctx,
								),
							);
						}}
					>
						<div className={styles.fields}>
							<Field label={t("projectFolder")} icon={<FolderOpenIcon />}>
								<input
									required
									name="folder"
									autoCapitalize="none"
									spellCheck={false}
									autoComplete="off"
									placeholder={t("folderPlaceholder")}
									defaultValue={config.folder}
									onChange={(e) => {
										setFolderDraft(e.target.value.trim());
										selectScript(undefined);
									}}
								/>
							</Field>
							<div className={styles.pair}>
								<Field label={t("launch")} icon={<TerminalIcon />} select>
									<select
										value={script}
										disabled={waiting || action.pending}
										onChange={(e) => selectScript(e.target.value)}
									>
										<option value="">{waiting ? t("loading") : t("direct")}</option>
										{missing && !scripts.some((s) => s.name === script) && (
											<option disabled value={script}>
												npm run {script} · {t("missing")}
											</option>
										)}
										{scripts.map((s) => (
											<option key={s.name} value={s.name} disabled={!s.supported}>
												npm run {s.name}
												{!s.supported ? ` · ${t("unsupported")}` : s.path ? ` → ${s.path}` : ""}
											</option>
										))}
									</select>
								</Field>
								<Field label={t("port")} icon={<SettingsEthernetIcon />} select>
									<select name="port" defaultValue={config.port}>
										<option value={0}>{t("automatic")}</option>
										{ports.map((n) => (
											<option key={n} value={n}>
												{n}
											</option>
										))}
									</select>
								</Field>
							</div>
							<div className={styles.sharing}>
								{network}
								{interfaces}
								{binding && <code className={styles.binding}>{binding}</code>}
								<small>{sharing ? t("trustWarning") : t("privateHint")}</small>
							</div>
						</div>
						<footer className={styles.footer}>
							<small>
								<InfoIcon />
								{t("saveOnStart")}
							</small>
							<Action
								tone="primary"
								iconStart={<BoltIcon />}
								type="submit"
								pending={action.pending}
								disabled={choices !== null || waiting || Boolean(missing)}
							>
								{t("start")}
							</Action>
						</footer>
					</form>
				)}
				{live && (
					<>
						<div className={styles.toolbar}>
							{inline && (
								<a href={url} target="_blank" rel="noreferrer" className={styles.address}>
									<ComputerIcon />
									{url}
									<OpenInNewIcon />
								</a>
							)}
							{network}
							{interfaces}
							{inline && (
								<>
									<Action tone="quiet" iconStart={<RefreshIcon />} onClick={() => reload((v) => v + 1)}>
										{t("refresh")}
									</Action>
									{!overview && (
										<Capture
											key={`${revision}:${url}`}
											frame={frame}
											project={name}
											profile={config.script ?? ""}
										/>
									)}
								</>
							)}
						</div>
						{inline && shared && (
							<div className={styles.lan}>
								<ShareLink key={lanUrl} url={lanUrl} />
								<QRCodeSVG value={lanUrl} size={116} marginSize={4} level="M" title={t("phoneQr")} />
							</div>
						)}
						{!inline && (
							<section className={styles.remote}>
								{mode === "external" ? (
									<>
										<QRCodeSVG value={lanUrl} size={222} marginSize={4} level="M" title={t("networkQr")} />
										<a className={styles.open} href={lanUrl} target="_blank" rel="noopener noreferrer">
											{t("openBrowser")}
											<OpenInNewIcon />
										</a>
										<ShareLink key={lanUrl} url={lanUrl} />
										<small>{t("sameNetwork")}</small>
									</>
								) : (
									<p>{t("remoteHint")}</p>
								)}
							</section>
						)}
						{mode !== "inline" && (
							<div className={styles.center}>
								<Action onClick={() => setUseLocal((v) => !v)}>
									{useLocal ? t("autoMode") : t("localPreview")}
								</Action>
							</div>
						)}
						{inline && (
							<div className={styles.frame} ref={frame}>
								<SiteFrame key={`${revision}:${url}`} url={url} name={name} />
							</div>
						)}
					</>
				)}
			</div>
		</div>
	);
}

// A hot-loaded plugin cannot update the CSP of a document already open in WebKit.
function SiteFrame({ url, name }: { url: string; name: string }) {
	const { t } = useMessages(messages);
	const [phase, setPhase] = useState<"waiting" | "ready" | "blocked">("waiting");
	useEffect(() => {
		const onViolation = (event: SecurityPolicyViolationEvent) => {
			if (
				event.disposition === "report" ||
				!["frame-src", "child-src", "default-src"].includes(event.effectiveDirective)
			)
				return;
			if (event.blockedURI === url || event.blockedURI === `${url}/`) setPhase("blocked");
		};
		document.addEventListener("securitypolicyviolation", onViolation);
		setPhase("ready");
		return () => document.removeEventListener("securitypolicyviolation", onViolation);
	}, [url]);
	if (phase === "waiting") return <output>{t("loading")}</output>;
	if (phase === "blocked")
		return (
			<div role="alert">
				<p>{t("blocked")}</p>
				<Action iconStart={<RefreshIcon />} onClick={() => window.location.reload()}>
					{t("reloadPi")}
				</Action>
			</div>
		);
	return (
		<iframe
			title={t("frameTitle", name)}
			src={url}
			sandbox="allow-scripts allow-same-origin"
			allow="autoplay; fullscreen"
			referrerPolicy="no-referrer"
			className={styles.site}
		/>
	);
}

function ShareLink({ url }: { url: string }) {
	const { t } = useMessages(messages);
	const [notice, setNotice] = useState<"copied" | "copyFailed">();
	return (
		<div className={styles.row}>
			<span className={styles.muted}>{t("network")}</span>
			<a className={styles.address} href={url} target="_blank" rel="noreferrer">
				{url}
				<OpenInNewIcon />
			</a>
			<Action
				tone="quiet"
				iconStart={<LinkIcon />}
				onClick={async () => {
					try {
						await navigator.clipboard.writeText(url);
						setNotice("copied");
					} catch {
						setNotice("copyFailed");
					}
				}}
			>
				{t("copy")}
			</Action>
			{notice && <output>{t(notice)}</output>}
		</div>
	);
}
