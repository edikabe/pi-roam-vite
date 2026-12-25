import { forbidden, invalid } from "@earendil-works/pi-roam/v1";
import { vite } from "./plugin.ts";

const phases = {
	idle: "Stopped",
	running: "Running",
	starting: "Starting…",
	stopping: "Stopping…",
	error: "Error",
};

// The runner shares stable keys, not a particular reader’s language.
const details = {
	folderMissing: "Choose an existing local project folder.",
	folderRoot: "Choose a project folder, not the filesystem root or your home folder.",
	viteMissing: "Vite not found. Install the project’s dependencies.",
	viteStopped: "Vite has stopped.",
	sharingStopped: "Sharing stopped. Check the network, port and saved settings.",
	scriptUnavailable: "Script missing or unsupported. Choose a Vite command in the panel.",
	saveFailed: "Could not save settings. Vite is still stopped.",
	nodeMissing: "Node.js not found.",
	portUnavailable: "No port is available from 5173 to 5192. Free a port and try again.",
	viteExited: "Vite stopped unexpectedly. Run Vite in a project terminal to see its output.",
	nodeFailed: "Could not start Node.js. Check its installation and permissions.",
	sharingFailed: "Sharing unavailable. Vite is still accessible locally. Turn sharing off and back on to retry.",
	timedOut: "Vite took too long to start.",
	startFailed: "Could not start the project. Check the folder and permissions.",
	interfaceChanged: "Network interface missing or address changed. Choose a private interface in settings.",
};

const refusals = {
	privateInterface: "Choose an available private network interface.",
	localOnly: "Local mode does not accept a network interface.",
	invalidPort: "Choose port 0 or a port from 5173 to 5192.",
	absolutePath: "Enter an absolute path.",
	deviceRequired: "Access to this device is required.",
	cannotCreate: "Only authorized people and agents can create a panel.",
	notLocal: "This machine is not local.",
	waitForVite: "Wait for Vite to start.",
	chooseFolder: "Choose a project folder.",
	alreadyRunning: "Vite is already running.",
	stopFirst: "Stop Vite before changing the project.",
	busy: "An operation is already in progress.",
	unavailable: "Vite is unavailable.",
};

const en = {
	...phases,
	...details,
	...refusals,
	title: "Vite Dev Server",
	view: "Preview",
	dashboard: "Vite Dashboard",
	dashboardControl: "Manage accessible Vite servers",
	servers: "Servers",
	active: (n: string) => `Running servers · ${n}`,
	noneRunning: "No Vite servers running in your accessible projects.",
	openPanel: "Open panel",
	stopAll: "Stop all",
	confirmAll: (n: string) => `Stop these servers (${n})? All connected previews will disconnect.`,
	confirm: "Confirm stop",
	cancel: "Cancel",
	qr: "QR code",
	hideQr: "Hide QR code",
	since: (duration: string) => `Running for ${duration}`,
	localOnlyLabel: "Local only",
	scan: "Checking running servers…",
	back: "Back to preview",
	read: "See preview",
	control: "Manage local Vite",
	restart: "Restart",
	stop: "Stop",
	launch: "Launch profile",
	direct: "Run Vite directly",
	missing: "missing",
	unsupported: "unsupported",
	start: "Start Vite",
	shareWarning: "Devices on this network will be able to access the source code without a password.",
	share: "Share on the network",
	networkPicker: "Network to share on",
	chooseInterface: "Choose a network interface",
	noAddresses: "No private address available. Check your Wi-Fi connection and try again.",
	refresh: "Refresh",
	local: "Local",
	phoneQr: "Open the network URL on a phone",
	configure: "Configure project",
	autoPort: "Automatic port",
	thisDevice: "This device",
	projectFolder: "Project folder",
	folderPlaceholder: "/path/to/project",
	port: "Preferred port",
	automatic: "Automatic",
	trustWarning:
		"Only use a trusted project. A private address may belong to a VPN. Any device that can reach the port can access the source code.",
	saveOnStart: "Settings are saved when you start Vite.",
	networkQr: "Scan to open the project on the same network",
	openBrowser: "Open in browser",
	sameNetwork: "This link works on the same network as the Vite server.",
	remoteHint:
		"To open the project on this device, enable “Share on the network” and connect to the same network as the Vite server.",
	autoMode: "Return to automatic mode",
	localPreview: "I’m on the Mac · Show local preview",
	loading: "Loading preview…",
	blocked:
		"This Pi page’s security policy blocks the preview. Reload the Pi page to apply the plugin’s permissions. Vite will keep running.",
	reloadPi: "Reload Pi page",
	frameTitle: (name: string) => `${name} · Vite preview`,
	network: "Network",
	copied: "Link copied",
	copyFailed: "Copy the link above manually.",
	copy: "Copy link",
};

const fr = {
	idle: "Arrêté",
	running: "En ligne",
	starting: "Démarrage…",
	stopping: "Arrêt…",
	error: "Erreur",
	folderMissing: "Choisis un dossier de projet local existant.",
	folderRoot: "Choisis un dossier de projet, pas la racine ou le dossier personnel.",
	viteMissing: "Vite introuvable. Installe les dépendances du projet.",
	viteStopped: "Vite est arrêté.",
	sharingStopped: "Partage interrompu. Vérifie le réseau, le port et les réglages enregistrés.",
	scriptUnavailable: "Script absent ou incompatible. Choisis une commande Vite dans le panneau.",
	saveFailed: "Impossible d’enregistrer les réglages. Vite reste arrêté.",
	nodeMissing: "Node.js introuvable.",
	portUnavailable: "Aucun port disponible entre 5173 et 5192. Libère un port et réessaie.",
	viteExited: "Vite s’est arrêté de façon inattendue. Lance Vite dans un terminal du projet pour consulter sa sortie.",
	nodeFailed: "Impossible de lancer Node.js. Vérifie son installation et ses permissions.",
	sharingFailed: "Partage indisponible. Vite reste accessible en local. Décoche puis recoche pour réessayer.",
	timedOut: "Le démarrage de Vite a dépassé le délai imparti.",
	startFailed: "Impossible de démarrer le projet. Vérifie le dossier et les permissions.",
	interfaceChanged: "Interface absente ou adresse modifiée. Choisis une interface privée dans les réglages.",
	privateInterface: "Choisis une interface privée disponible.",
	localOnly: "Le mode local ne prend pas d’interface réseau.",
	invalidPort: "Choisis le port 0 ou un port entre 5173 et 5192.",
	absolutePath: "Saisis un chemin absolu.",
	deviceRequired: "L’accès à cet appareil est requis.",
	cannotCreate: "Seuls les utilisateurs et agents autorisés peuvent créer un panneau.",
	notLocal: "Cette machine n’est pas locale.",
	waitForVite: "Attends le démarrage de Vite.",
	chooseFolder: "Choisis un dossier de projet.",
	alreadyRunning: "Vite est déjà actif.",
	stopFirst: "Arrête Vite avant de modifier le projet.",
	busy: "Une opération est déjà en cours.",
	unavailable: "Vite est indisponible.",
	title: "Vite Dev Server",
	view: "Aperçu",
	dashboard: "Tableau de bord Vite",
	dashboardControl: "Gérer les serveurs Vite accessibles",
	servers: "Serveurs",
	active: (n: string) => `Serveurs actifs · ${n}`,
	noneRunning: "Aucun serveur Vite actif dans tes projets accessibles.",
	openPanel: "Ouvrir le panneau",
	stopAll: "Tout arrêter",
	confirmAll: (n: string) => `Arrêter ces serveurs (${n}) ? Tous les aperçus connectés seront déconnectés.`,
	confirm: "Confirmer l’arrêt",
	cancel: "Annuler",
	qr: "QR code",
	hideQr: "Masquer le QR code",
	since: (duration: string) => `En ligne depuis ${duration}`,
	localOnlyLabel: "Local uniquement",
	scan: "Recherche des serveurs actifs…",
	back: "Retour à l’aperçu",
	read: "Voir l’aperçu",
	control: "Piloter Vite sur cet appareil",
	restart: "Relancer",
	stop: "Arrêter",
	launch: "Lancement",
	direct: "Vite direct",
	missing: "absent",
	unsupported: "non compatible",
	start: "Démarrer Vite",
	shareWarning: "Les appareils sur ce réseau pourront accéder aux sources sans mot de passe.",
	share: "Ouvrir sur le réseau",
	networkPicker: "Réseau à partager",
	chooseInterface: "Choisir une interface réseau",
	noAddresses: "Aucune adresse privée disponible. Vérifie le Wi-Fi et réessaie.",
	refresh: "Actualiser",
	local: "Local",
	phoneQr: "Ouvrir l’URL réseau sur un téléphone",
	configure: "Configurer le projet",
	autoPort: "Port automatique",
	thisDevice: "Cet appareil",
	projectFolder: "Dossier du projet",
	folderPlaceholder: "/chemin/du/projet",
	port: "Port préféré",
	automatic: "Automatique",
	trustWarning:
		"Utilise uniquement un projet de confiance. Une adresse privée peut aussi appartenir à un VPN. Tout appareil qui peut joindre le port peut accéder aux sources.",
	saveOnStart: "Les réglages sont enregistrés au démarrage de Vite.",
	networkQr: "Scanner pour ouvrir le projet sur le même réseau",
	openBrowser: "Ouvrir dans le navigateur",
	sameNetwork: "Ce lien fonctionne sur le même réseau que le serveur Vite.",
	remoteHint:
		"Pour ouvrir le projet depuis cet appareil, active « Ouvrir sur le réseau » et connecte-toi au même réseau que le serveur Vite.",
	autoMode: "Revenir au mode automatique",
	localPreview: "Je suis sur le Mac · afficher l’aperçu local",
	loading: "Chargement de l’aperçu…",
	blocked:
		"La politique de sécurité de cette page Pi bloque l’aperçu. Recharge la page Pi pour récupérer les autorisations du plugin. Vite restera en marche.",
	reloadPi: "Recharger la page Pi",
	frameTitle: (name: string) => `${name} · Aperçu Vite`,
	network: "Réseau",
	copied: "Lien copié",
	copyFailed: "Copie le lien ci-dessus manuellement.",
	copy: "Copier le lien",
} satisfies typeof en;

export const messages = vite.messages({ en, fr });
export const english = messages.in(undefined);
export type Phase = keyof typeof phases;
export type Detail = keyof typeof details;
type Refusal = keyof typeof refusals;

function isStatusKey(key: string): key is Phase | Detail {
	return Object.hasOwn(phases, key) || Object.hasOwn(details, key);
}

// Status fields are strings in the existing contract. Keep unknown text intact.
export function statusText(t: typeof english, key: string) {
	return isStatusKey(key) ? t(key) : key;
}

// Chord shows the translated message to people and keeps the English reason for agents.
export function invalidRequest(key: Refusal) {
	return invalid("args", english(key), { message: messages.message(key) });
}

export function denied(key: Refusal) {
	return forbidden(english(key), { message: messages.message(key) });
}
