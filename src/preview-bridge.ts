import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Runs in the project's embedded preview, never in the Pi page. Only reply
// on a one-use port supplied by the local parent, never a global broadcast.
const client = `
if (window !== parent && location.hostname === '127.0.0.1') {
 let busy = false;
 window.addEventListener('message', async event => {
  if (event.source !== parent || event.data !== 'edikabe.vite.snapshot.v1' || !event.ports[0]) return;
  if (!/^https?:\\/\\/(?:localhost|127\\.0\\.0\\.1|\\[::1\\])(?::\\d+)?$/.test(event.origin)) return;
  const port = event.ports[0];
  if (busy) { port.postMessage(null); port.close(); return; }
  busy = true;
  try {
   const { default: render } = await import('/__edikabe_vite__/render.js');
   // Clone during an animation frame so actively drawing games can be read
   // before the browser discards their WebGL drawing buffer.
   await new Promise(resolve => requestAnimationFrame(resolve));
   const canvas = await render(document.documentElement, {
    logging: false, useCORS: true, imageTimeout: 2500,
    width: innerWidth, height: innerHeight, x: scrollX, y: scrollY,
    scale: Math.min(2, devicePixelRatio, 4096 / Math.max(innerWidth, innerHeight)),
    onclone: async doc => {
     for (const input of doc.querySelectorAll('input[type=password]')) input.value = '';
     // A cloned dialog keeps its open attribute but loses the browser top layer.
     // Restore modal layout only in the clone. The renderer skips ::backdrop.
     const originals = document.querySelectorAll('dialog[open]');
     doc.querySelectorAll('dialog[open]').forEach((dialog, index) => {
      const original = originals[index];
      if (!original?.matches(':modal')) return;
      const style = getComputedStyle(original, '::backdrop');
      const shade = doc.createElement('div');
      shade.style.cssText = 'all: initial; display: block; position: fixed; inset: 0; pointer-events: none;';
      shade.style.backgroundColor = style.backgroundColor;
      shade.style.opacity = style.opacity;
      dialog.before(shade);
      dialog.removeAttribute('open');
      dialog.showModal();
     });
     // WebKit can resolve fonts.ready before the clone's first layout.
     doc.documentElement.getBoundingClientRect();
     await doc.fonts.ready;
    }
   });
   port.postMessage(await new Promise(resolve => canvas.toBlob(resolve, 'image/png')));
  } catch { port.postMessage(null); }
  finally { port.close(); busy = false; }
 });
}`;

// Use Vite's normal CLI, including its command lock. A private config outside
// the project delegates to the original config loader, then adds a serve-only
// plugin. No change to package.json, build or source in the selected project.
export function previewConfig(cli: string, folder: string, args: string[], manifest: string) {
	const entry = join(dirname(cli), "../dist/node/index.js");
	let renderer: string;
	try {
		renderer = join(dirname(createRequire(manifest).resolve("html2canvas-pro")), "html2canvas-pro.esm.js");
	} catch {
		return;
	}
	if (!existsSync(entry) || !existsSync(renderer)) return;
	let config: string | undefined,
		loader: string | undefined,
		root = folder;
	const keep: string[] = [];
	for (let i = 0; i < args.length; i++) {
		const arg = args[i];
		const flag = arg.split("=")[0];
		if (flag === "--config" || flag === "-c") {
			config = arg.includes("=") ? arg.slice(flag.length + 1) : args[++i];
			if (!config) return;
		} else {
			keep.push(arg);
			if (["--mode", "-m", "--base", "--logLevel", "-l", "--configLoader", "--filter", "-f"].includes(flag)) {
				const value = arg.includes("=") ? arg.slice(flag.length + 1) : args[++i];
				if (!value) return;
				if (!arg.includes("=")) keep.push(value);
				if (flag === "--configLoader") loader = value;
			} else if (!arg.startsWith("-")) root = resolve(folder, arg);
		}
	}
	const options = JSON.stringify({ entry: pathToFileURL(entry).href, config, loader, root, renderer, client });
	const wrapper = `import { readFileSync } from 'node:fs';
const opts = ${options};
export default async env => {
 const {loadConfigFromFile} = await import(opts.entry);
 const source = await loadConfigFromFile(env, opts.config, opts.root, undefined, undefined, opts.loader);
 const config = source?.config || {};
 const bridge = {
  name:'edikabe:preview', apply:'serve',
  configResolved(resolved) {
   if (source) {
    resolved.configFile = source.path;
    resolved.configFileDependencies.push(source.path,...source.dependencies);
   }
  },
  configureServer(server) {
   server.middlewares.use((req,res,next) => {
    if (req.url !== '/__edikabe_vite__/bridge.js' && req.url !== '/__edikabe_vite__/render.js') return next();
    res.setHeader('Content-Type','text/javascript; charset=utf-8');
    res.setHeader('Cache-Control','no-store');
    if (!/^127\\.0\\.0\\.1:\\d+$/.test(req.headers.host || '')) return res.end('');
    res.end(req.url.endsWith('bridge.js') ? opts.client : readFileSync(opts.renderer));
   });
  },
  transformIndexHtml() {
   return [{tag:'script',attrs:{type:'module',src:'/__edikabe_vite__/bridge.js'},injectTo:'head'}];
  }
 };
 return {...config,plugins:[...(config.plugins || []),bridge]};
};`;
	const dir = mkdtempSync(join(tmpdir(), "edikabe-vite-"));
	const file = join(dir, "preview.mjs");
	const cleanup = () => rmSync(dir, { recursive: true, force: true });
	try {
		writeFileSync(file, wrapper);
		return { args: [...keep, "--config", file], cleanup };
	} catch (error) {
		cleanup();
		throw error;
	}
}
