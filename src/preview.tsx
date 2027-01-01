import { sessionOf } from "@earendil-works/pi-roam/v1";
import {
	AppsIcon,
	ArrowBackIcon,
	BoltIcon,
	CloseIcon,
	ErrorIcon,
	ErrorLine,
	FolderOpenIcon,
	ImageIcon,
	InfoIcon,
	LanIcon,
	LinkIcon,
	OpenInNewIcon,
	Popover,
	RefreshIcon,
	RestartAltIcon,
	SettingsEthernetIcon,
	StopCircleIcon,
	TerminalIcon,
	type ThingViewProps,
	useMessages,
} from "@earendil-works/pi-roam/v1/web";
import { useConversationLocation } from "@earendil-works/pi-roam/v1/web/sessions";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ports, type Server, type TargetInfo } from "./contract.ts";
import { ServerList } from "./dashboard.tsx";
import { siteUrl } from "./island.ts";
import { useLinkedPage } from "./links/navigation.ts";
import { messages, statusText } from "./messages.ts";
import styles from "./panel.module.css";
import { usePanelAction } from "./panel-action.ts";
import { ProjectLink } from "./project-link.tsx";
import { Capture } from "./selection.tsx";
import { liveLink, preferred, previewMode } from "./share.ts";
import { SiteFrame } from "./site-frame.tsx";
import { Action, Brand, Field, Toggle } from "./ui.tsx";

export function Screen({ held, workspace, thing }: ThingViewProps<typeof Server, ["status", "config", "isDemo"]>) {
	const { t, locale } = useMessages(messages);
	const { phase, url, lanUrl, detail } = held.data.status;
	const { config, isDemo } = held.data;
	const name = config.folder.split("/").filter(Boolean).pop() || "Vite";
	const control = held.can.control;
	const action = usePanelAction(held);
	const frame = useRef<HTMLDivElement>(null);
	const controls = useRef<HTMLDivElement>(null);
	const [selecting, setSelecting] = useState(false);

	const [folderDraft, setFolderDraft] = useState<string>();
	const folder = folderDraft ?? config.folder;
	const [portDraft, setPortDraft] = useState<number>();
	const [selected, selectScript] = useState<string>();
	const [catalog, setCatalog] = useState<{
		folder: string;
		scripts: { name: string; path: string; supported: boolean }[];
	}>();
	useEffect(() => {
		if (phase === "running" && !isDemo) {
			setPortDraft(undefined);
			setFolderDraft(undefined);
			selectScript(undefined);
			setCatalog(undefined);
		}
	}, [phase, isDemo]);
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
	const previousFolder = useRef(config.folder);
	useEffect(() => {
		if (previousFolder.current === config.folder || isDemo) return;
		previousFolder.current = config.folder;
		setDraft(undefined);
		setChoices(null);
		selectScript(undefined);
	}, [config.folder, isDemo]);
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
	const { visit, reset } = useLinkedPage(thing, url);
	const linked = visit && visit.href !== URL.parse(url)?.href ? visit.href : undefined;
	useEffect(() => {
		if (visit) setOverview(false);
	}, [visit]);

	// Observe the panel owner, not the chat where a cross-session link was clicked.
	const owner = useConversationLocation(sessionOf(workspace), undefined);
	const ownerLocation =
		owner.kind === "ready" ? JSON.stringify([owner.key, owner.chosen?.machine, owner.chosen?.folder]) : owner.kind;
	const probe = usePanelAction(held);
	const [info, setInfo] = useState<TargetInfo>();
	const [kept, keep] = useState("");
	const [revisionTarget, refresh] = useState(0);
	const inspect = useEffectEvent(() => (control ? probe.overlap((ctx) => control.target({}, ctx)) : undefined));
	// biome-ignore lint/correctness/useExhaustiveDependencies: recheck the native folder after navigation and explicit actions
	useEffect(() => {
		if (!canQuery || isDemo || (!stopped && !live)) return;
		let request = 0;
		const reloadTarget = () => {
			const ticket = ++request;
			void inspect()?.then((result) => {
				if (ticket === request && result.kind === "done") setInfo(result.value);
			});
		};
		reloadTarget();
		window.addEventListener("focus", reloadTarget);
		return () => {
			request++;
			window.removeEventListener("focus", reloadTarget);
		};
	}, [canQuery, isDemo, stopped, live, config.folder, thing, revisionTarget, ownerLocation]);
	const target = !isDemo && info?.folder === config.folder ? info : undefined;
	const automatic = !!target?.auto && folderDraft === undefined;
	const identity = JSON.stringify([target?.startedAt, target?.session, config.folder]);
	const needsTarget = !!control && folderDraft === undefined && (!target || (automatic && !target.session));
	function choose(follow: boolean) {
		if (!control || !target) return;
		void action
			.run((ctx) =>
				control.target(
					{
						follow,
						...(follow ? { expected: target.session } : {}),
						...(live ? { startedAt: target.startedAt } : {}),
					},
					ctx,
				),
			)
			.then((result) => {
				if (result.kind === "done") {
					setFolderDraft(undefined);
					selectScript(undefined);
					setDraft(undefined);
					setChoices(null);
					setInfo(result.value);
				}
				refresh((n) => n + 1);
			});
	}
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
		<div className={styles.panel} lang={locale ?? "en"} data-preview={live && inline && !showServers}>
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
			<div className={styles.screen} ref={controls} data-live={live} hidden={showServers}>
				<header className={styles.header} inert={selecting}>
					<div className={styles.identity}>
						<Brand />
						<div className={styles.name}>
							<div className={styles.row}>
								<strong title={config.folder}>{name}</strong>
								<output className={styles.status} data-phase={phase}>
									{statusText(t, phase)}
								</output>
							</div>
							{isDemo ? (
								<small>{t("demoActive")}</small>
							) : (
								live && config.script && <code className={styles.command}>npm run {config.script}</code>
							)}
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
										if (!isDemo) setDraft(undefined);
										action.run((ctx) => control.stop(ctx));
									}}
								>
									{t("stop")}
								</Action>
							</>
						)}
					</div>
				</header>
				{control && target && (
					<>
						<div className={styles.meta}>
							<span>{t(automatic ? "sessionAuto" : "manualFolder")}</span>
							{target.branch && folder === config.folder && <code dir="auto">{target.branch}</code>}
							{stopped && (automatic || target.session) && (
								<Action tone="quiet" disabled={action.pending} onClick={() => choose(!automatic)}>
									{t(automatic ? "pinFolder" : "useSession")}
								</Action>
							)}
						</div>
						{automatic && !target.session && <output>{t("noSession")}</output>}
						{live && target.session && target.session !== config.folder && kept !== identity && (
							<section className={styles.target}>
								<div>
									{t("serverPath")} · <code>{config.folder}</code>
								</div>
								<div>
									{t("sessionPath")} · <code>{target.session}</code>
								</div>
								<div className={styles.row}>
									<Action disabled={action.pending} onClick={() => keep(identity)}>
										{t("keepServer")}
									</Action>
									<Action tone="danger" pending={action.pending} onClick={() => choose(true)}>
										{t("switchFolder")}
									</Action>
								</div>
							</section>
						)}
					</>
				)}
				<ErrorLine text={action.error ?? lookup.error ?? probe.error} />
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
							if (needsTarget || action.pending || waiting || missing || choices !== null) return;
							const data = new window.FormData(e.currentTarget);
							setChoices(null);
							setDraft(undefined);
							action
								.run((ctx) =>
									control.launchTarget(
										{
											auto: automatic,
											config: {
												folder: String(data.get("folder")).trim(),
												script,
												port: Number(data.get("port")),
												lan: Boolean(binding),
												...(binding ? { binding } : {}),
											},
										},
										ctx,
									),
								)
								.then(() => refresh((n) => n + 1));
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
									value={folderDraft ?? config.folder}
									onChange={(e) => {
										setFolderDraft(e.target.value);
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
									<select
										name="port"
										value={portDraft ?? config.port}
										onChange={(e) => setPortDraft(Number(e.target.value))}
									>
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
								disabled={needsTarget || choices !== null || waiting || Boolean(missing)}
							>
								{t("start")}
							</Action>
						</footer>
					</form>
				)}
				{control && stopped && (
					<div className={styles.demo}>
						<small>{t("demoHint")}</small>
						<Action
							tone="accent"
							iconStart={<ImageIcon />}
							disabled={action.pending}
							onClick={() => {
								setChoices(null);
								action.run((ctx) => control.demo(ctx));
							}}
						>
							{t("tryDemo")}
						</Action>
					</div>
				)}
				{live && (
					<>
						<div className={styles.toolbar} inert={selecting}>
							{inline && <ProjectLink workspace={workspace} thing={thing} url={url} computer />}
							{network}
							{interfaces}
							{inline && (
								<>
									{linked && (
										<Action tone="quiet" iconStart={<ArrowBackIcon />} onClick={reset}>
											{t("launchPage")}
										</Action>
									)}
									<Action tone="quiet" iconStart={<RefreshIcon />} onClick={() => reload((v) => v + 1)}>
										{t("refresh")}
									</Action>
									{!overview && (
										<Capture
											key={`${revision}:${url}`}
											frame={frame}
											controls={controls}
											onSelecting={setSelecting}
											project={name}
											profile={config.script ?? ""}
										/>
									)}
								</>
							)}
							{/* Keep the inert toolbar's height stable for capture, but dismiss its portaled QR. */}
							{inline && shared && !showServers && (
								<ShareLink key={`${lanUrl}:${selecting}`} url={lanUrl} compact />
							)}
						</div>
						{!inline && (
							<section className={styles.remote}>
								{mode === "external" ? (
									<>
										<QRCodeSVG value={lanUrl} size={222} marginSize={4} level="M" title={t("networkQr")} />
										<a
											data-prism-external=""
											className={styles.open}
											href={lanUrl}
											target="_blank"
											rel="noopener noreferrer"
										>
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
					</>
				)}
			</div>
			{live && inline && (
				<div className={styles.frame} ref={frame} hidden={showServers}>
					<SiteFrame key={`${revision}:${url}`} url={siteUrl(linked ?? url, isDemo, locale)} name={name} />
				</div>
			)}
		</div>
	);
}

function ShareLink({ url, compact = false }: { url: string; compact?: boolean }) {
	const { t } = useMessages(messages);
	const [notice, setNotice] = useState<"copied" | "copyFailed">();
	return (
		<div className={compact ? styles.lan : styles.row}>
			<span className={styles.muted}>{t("network")}</span>
			<a data-prism-external="" className={styles.address} href={url} target="_blank" rel="noreferrer">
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
			{compact && <PhoneCode url={url} />}
			{notice && <output>{t(notice)}</output>}
		</div>
	);
}

function PhoneCode({ url }: { url: string }) {
	const { t } = useMessages(messages);
	return (
		<Popover.Root>
			<Popover.Trigger render={<Action tone="quiet" />}>
				<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
					<path fillRule="evenodd" d="M1 1h8v8H1zM3 3v4h4V3zM11 1h8v8h-8zM13 3v4h4V3zM1 11h8v8H1zM3 13v4h4v-4z" />
					<path d="M11 11h3v3h-3zm5 0h3v5h-3zm-5 5h5v3h-5zm6 1h2v2h-2z" />
				</svg>
				{t("qr")}
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner sideOffset={6}>
					<Popover.Popup className={styles.phoneCode} aria-label={t("qr")}>
						<div className={styles.header}>
							<Popover.Title>{t("qr")}</Popover.Title>
							<Popover.Close render={<Action tone="quiet" aria-label={t("hideQr")} />}>
								<CloseIcon />
							</Popover.Close>
						</div>
						<QRCodeSVG value={url} size={208} marginSize={4} level="M" title={t("phoneQr")} />
						<Popover.Description>{t("networkQr")}</Popover.Description>
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}
