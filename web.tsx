import { Button } from "@earendil-works/elanor-react";
import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { ErrorLine, MonitoringIcon, type ThingViewProps, thingPage, useMessages } from "@earendil-works/pi-roam/v1/web";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Dashboard, Overview, Preview, ports, Server } from "./contract.ts";
import { DashboardPage, ServerList } from "./dashboard.tsx";
import { messages, statusText } from "./messages.ts";
import { usePanelAction } from "./panel-action.ts";
import { Capture } from "./selection.tsx";
import { liveLink, preferred, previewMode } from "./share.ts";
export default defineFacet((_host, self) => {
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
	const settings = useRef<HTMLFormElement>(null);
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
	return (
		<>
			{overview && control && (
				<div style={{ display: "grid", gap: 14 }}>
					<div>
						<Button onClick={() => setOverview(false)}>← {t("back")}</Button>
					</div>
					<ServerList control={control} />
				</div>
			)}
			<div style={{ display: overview && control ? "none" : "contents" }}>
				<div
					lang={locale ?? "en"}
					style={{ display: "flex", flexDirection: "column", gap: 12, height: "100%", minHeight: "60vh" }}
				>
					<div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
						<strong title={config.folder}>{name}</strong>
						{control && <Button onClick={() => setOverview(true)}>{t("servers")}</Button>}
						<output>
							<span style={{ color: live ? "#18ae88" : "#999" }}>●</span> {statusText(t, phase)}
						</output>
						{control && phase === "running" && (
							<>
								<Button pending={action.pending} onClick={() => action.run((ctx) => control.restart(ctx))}>
									{t("restart")}
								</Button>
								<Button
									pending={action.pending}
									onClick={() => {
										setChoices(null);
										setDraft(undefined);
										action.run((ctx) => control.stop(ctx));
									}}
								>
									{t("stop")}
								</Button>
							</>
						)}
						{live && config.script && <code>npm run {config.script}</code>}
						{control && stopped && !waiting && (scripts.length > 0 || Boolean(script)) && (
							<label>
								{t("launch")}{" "}
								<select value={script} disabled={action.pending} onChange={(e) => selectScript(e.target.value)}>
									<option value="">{t("direct")}</option>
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
							</label>
						)}
						{control && stopped && (
							<Button
								pending={action.pending}
								disabled={choices !== null || waiting || Boolean(missing)}
								onClick={() => settings.current?.requestSubmit()}
							>
								{t("start")}
							</Button>
						)}
						{control && (live || phase === "idle" || phase === "error") && (
							<label style={{ display: "inline-flex", gap: 6, alignItems: "center" }} title={t("shareWarning")}>
								<input
									type="checkbox"
									checked={Boolean(binding) || choices !== null}
									disabled={action.pending}
									onChange={(e) => void toggle(e.target.checked)}
								/>
								{t("share")}
							</label>
						)}
						{choices &&
							(choices.length ? (
								<select
									aria-label={t("networkPicker")}
									defaultValue=""
									onChange={(e) => changeNetwork(e.target.value)}
								>
									<option value="" disabled>
										{t("chooseInterface")}
									</option>
									{choices.map((n) => (
										<option key={n.id} value={n.id}>
											{n.name} · {n.address}
										</option>
									))}
								</select>
							) : (
								<small>{t("noAddresses")}</small>
							))}
						{!overview && live && inline && <Capture key={`${revision}:${url}`} frame={frame} />}
						{live && inline && <Button onClick={() => reload((v) => v + 1)}>{t("refresh")}</Button>}
					</div>
					<ErrorLine text={action.error ?? lookup.error} />
					{live && inline && (
						<div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
							<div style={{ display: "grid", gap: 8 }}>
								<span>
									{t("local")} ·{" "}
									<a href={url} target="_blank" rel="noreferrer">
										{url} ↗
									</a>
								</span>
								{shared && <ShareLink key={lanUrl} url={lanUrl} />}
							</div>
							{shared && <QRCodeSVG value={lanUrl} size={148} marginSize={4} level="M" title={t("phoneQr")} />}
						</div>
					)}
					{detail && <pre style={{ whiteSpace: "pre-wrap" }}>{statusText(t, detail)}</pre>}
					{control && (phase === "idle" || phase === "error") && (
						<details key={JSON.stringify(config)} open={!config.folder || undefined}>
							<summary style={{ cursor: "pointer", overflowWrap: "anywhere" }}>
								{config.folder || t("configure")} · {config.port || t("autoPort")} ·{" "}
								{binding || t("thisDevice")}
							</summary>
							<form
								ref={settings}
								style={{ display: "grid", gap: 12, padding: "14px 0" }}
								onSubmit={(e) => {
									e.preventDefault();
									if (waiting || missing || choices !== null) return;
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
								<label>
									{t("projectFolder")}
									<input
										required
										style={{ display: "block", width: "100%", boxSizing: "border-box", padding: 8 }}
										name="folder"
										placeholder={t("folderPlaceholder")}
										defaultValue={config.folder}
										onChange={(e) => {
											setFolderDraft(e.target.value.trim());
											selectScript(undefined);
										}}
									/>
								</label>
								<label>
									{t("port")}{" "}
									<select name="port" defaultValue={config.port}>
										<option value={0}>{t("automatic")}</option>
										{ports.map((n) => (
											<option key={n} value={n}>
												{n}
											</option>
										))}
									</select>
								</label>
								<small>{t("trustWarning")}</small>
								<small>{t("saveOnStart")}</small>
							</form>
						</details>
					)}
					{live && !inline && (
						<section
							style={{
								display: "grid",
								justifyItems: "center",
								gap: 16,
								textAlign: "center",
								padding: "24px 8px",
								overflowWrap: "anywhere",
							}}
						>
							{mode === "external" ? (
								<>
									<QRCodeSVG value={lanUrl} size={222} marginSize={4} level="M" title={t("networkQr")} />
									<a
										href={lanUrl}
										target="_blank"
										rel="noopener noreferrer"
										style={{ fontWeight: 600, fontSize: "1.1em" }}
									>
										{t("openBrowser")} ↗
									</a>
									<ShareLink key={lanUrl} url={lanUrl} />
									<small>{t("sameNetwork")}</small>
								</>
							) : (
								<p>{t("remoteHint")}</p>
							)}
						</section>
					)}
					{live && mode !== "inline" && (
						<div style={{ textAlign: "center" }}>
							<button type="button" onClick={() => setUseLocal((v) => !v)}>
								{useLocal ? t("autoMode") : t("localPreview")}
							</button>
						</div>
					)}
					{live && inline && (
						<div ref={frame} style={{ position: "relative", display: "flex", flex: 1, minHeight: "50vh" }}>
							<SiteFrame key={`${revision}:${url}`} url={url} name={name} />
						</div>
					)}
				</div>
			</div>
		</>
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
				<Button onClick={() => window.location.reload()}>{t("reloadPi")}</Button>
			</div>
		);
	return (
		<iframe
			title={t("frameTitle", name)}
			src={url}
			sandbox="allow-scripts allow-same-origin"
			allow="autoplay; fullscreen"
			referrerPolicy="no-referrer"
			style={{
				width: "100%",
				flex: 1,
				minHeight: "50vh",
				border: 0,
				borderRadius: 12,
				background: "#101018",
			}}
		/>
	);
}

function ShareLink({ url }: { url: string }) {
	const { t } = useMessages(messages);
	const [notice, setNotice] = useState<"copied" | "copyFailed">();
	return (
		<div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
			<span>
				{t("network")} ·{" "}
				<a href={url} target="_blank" rel="noreferrer">
					{url} ↗
				</a>
			</span>
			<Button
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
			</Button>
			<output>{notice && t(notice)}</output>
		</div>
	);
}
