import { Button } from "@earendil-works/elanor-react";
import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { ErrorLine, MonitoringIcon, type ThingViewProps, thingPage, useAction } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useState } from "react";
import { messages, Preview, ports, Server } from "./contract.ts";
export default defineFacet((_host, self) => {
	thingPage(self, Server, {
		title: messages.message("title"),
		icon: MonitoringIcon,
		views: [
			{ id: Preview, title: messages.message("view"), area: "main", component: Screen, read: ["status", "config"] },
		],
	});
	self.contribute(Translations, messages.translations);
});
const labels: Record<string, string> = {
	idle: "Arrêté",

	running: "En ligne",
	starting: "Démarrage…",
	stopping: "Arrêt…",
	error: "Erreur",
};
function Screen({ held }: ThingViewProps<typeof Server, ["status", "config"]>) {
	const { phase, url, detail } = held.data.status;
	const config = held.data.config;
	const name = config.folder.split("/").filter(Boolean).pop() || "Vite";
	const control = held.can.control;
	const action = useAction(held);
	const [networks, setNetworks] = useState<{ name: string; address: string; id: string }[]>([]);
	async function refresh() {
		if (!control) return;
		const answer = await action.overlap((ctx) => control.networks({}, ctx));
		if (answer.kind === "done") setNetworks(answer.value.interfaces);
	}
	const [revision, reload] = useState(0);
	const live = phase === "running";
	const blocked =
		window.location.protocol === "https:" && url.startsWith("http:") && !url.startsWith("http://127.0.0.1:");
	return (
		<div style={{ display: "flex", flexDirection: "column", gap: 12, height: "100%", minHeight: "60vh" }}>
			<div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
				<strong title={config.folder}>{name}</strong>
				<output>
					<span style={{ color: live ? "#18ae88" : "#999" }}>●</span> {labels[phase]}
				</output>
				{control && phase === "running" && (
					<>
						<Button pending={action.pending} onClick={() => action.run((ctx) => control.restart(ctx))}>
							Relancer
						</Button>
						<Button pending={action.pending} onClick={() => action.run((ctx) => control.stop(ctx))}>
							Arrêter
						</Button>
					</>
				)}
				{control && config.folder && (phase === "idle" || phase === "error") && (
					<Button pending={action.pending} onClick={() => action.run((ctx) => control.start(ctx))}>
						Démarrer Vite
					</Button>
				)}
				{live && (
					<>
						<span>
							{config.binding?.split("@").slice(0, -1).join("@") || "Local"} ·{" "}
							<a href={url} target="_blank" rel="noreferrer">
								{url} ↗
							</a>
						</span>
						{!blocked && <Button onClick={() => reload((v) => v + 1)}>Actualiser</Button>}
					</>
				)}
			</div>
			<ErrorLine text={action.error} />
			{detail && <pre style={{ whiteSpace: "pre-wrap" }}>{detail}</pre>}
			{control && (phase === "idle" || phase === "error") && (
				<details
					key={JSON.stringify(config)}
					open={!config.folder || undefined}
					onToggle={(e) => {
						if (e.currentTarget.open) void refresh();
					}}
				>
					<summary style={{ cursor: "pointer", overflowWrap: "anywhere" }}>
						{config.folder || "Configurer le projet"} · {config.port || "Port auto"} ·{" "}
						{config.lan ? config.binding : "Cet appareil"}
					</summary>
					<form
						style={{ display: "grid", gap: 12, padding: "14px 0" }}
						onSubmit={(e) => {
							e.preventDefault();
							const data = new FormData(e.currentTarget);
							action.run((ctx) =>
								control.configure(
									{
										folder: String(data.get("folder")).trim(),
										port: Number(data.get("port")),
										lan: Boolean(data.get("binding")),
										...(data.get("binding") ? { binding: String(data.get("binding")) } : {}),
									},
									ctx,
								),
							);
						}}
					>
						<label>
							Dossier du projet
							<input
								required
								style={{ display: "block", width: "100%", boxSizing: "border-box", padding: 8 }}
								name="folder"
								placeholder="/chemin/du/projet"
								defaultValue={config.folder}
							/>
						</label>
						<label>
							Port{" "}
							<select name="port" defaultValue={config.port}>
								<option value={0}>Automatique</option>
								{ports.map((n) => (
									<option key={n} value={n}>
										{n}
									</option>
								))}
							</select>
						</label>
						<NetworkSelect initial={config.binding ?? ""} networks={networks} />
						<button type="button" onClick={() => void refresh()}>
							Actualiser les interfaces
						</button>
						<small>
							Utilise uniquement un projet de confiance. Une adresse privée peut aussi appartenir à un VPN. Tout
							appareil qui peut joindre le port peut accéder aux sources.
						</small>
						<button type="submit" disabled={action.pending}>
							Enregistrer
						</button>
					</form>
				</details>
			)}
			{live &&
				(blocked ? (
					<p>Pi est en HTTPS et Vite en HTTP. Ouvre le lien ci-dessus pour voir le site.</p>
				) : (
					<SiteFrame key={`${revision}:${url}`} url={url} name={name} />
				))}
		</div>
	);
}

// A hot-loaded plugin cannot update the CSP of a document already open in WebKit.
function SiteFrame({ url, name }: { url: string; name: string }) {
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
	if (phase === "waiting") return <output>Chargement de l’aperçu…</output>;
	if (phase === "blocked")
		return (
			<div role="alert">
				<p>
					La politique de sécurité de cette page Pi bloque l’aperçu. Recharge la page Pi pour récupérer les
					autorisations du plugin. Vite restera en marche.
				</p>
				<Button onClick={() => window.location.reload()}>Recharger la page Pi</Button>
			</div>
		);
	return (
		<iframe
			title={`${name} · Vite`}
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

function NetworkSelect({
	initial,
	networks,
}: {
	initial: string;
	networks: { name: string; address: string; id: string }[];
}) {
	const [selection, setSelection] = useState(initial);
	return (
		<label>
			Écouter sur{" "}
			<select name="binding" value={selection} onChange={(event) => setSelection(event.target.value)}>
				<option value="">Local uniquement · 127.0.0.1</option>
				{selection && !networks.some((n) => n.id === selection) && (
					<option value={selection}>{selection} · à vérifier</option>
				)}
				{networks.map((n) => (
					<option key={n.id} value={n.id}>
						{n.name} · {n.address}
					</option>
				))}
			</select>
		</label>
	);
}
