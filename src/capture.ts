import { type Mark, paint } from "./annotations.ts";
export type Point = { x: number; y: number };
export type Box = Point & { width: number; height: number };
export function rectangle(a: Point, b: Point): Box {
	return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y) };
}
export function pixel(point: Point, bounds: Box, width: number, height: number): Point {
	const scale = (value: number, start: number, size: number, max: number) =>
		Math.round(Math.max(0, Math.min(1, (value - start) / size)) * max);
	return { x: scale(point.x, bounds.x, bounds.width, width), y: scale(point.y, bounds.y, bounds.height, height) };
}
// The iframe can only reply to a single explicit snapshot request. It cannot
// attach files: that requires the separate confirmation in the parent UI.
export function snapshot(frame: HTMLIFrameElement, signal: AbortSignal) {
	return new Promise<Blob>((resolve, reject) => {
		const target = frame.contentWindow;
		const origin = new URL(frame.src).origin;
		if (!target || signal.aborted || !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) return reject(Error());
		const { port1, port2 } = new MessageChannel();
		function cleanup() {
			clearTimeout(timer);
			signal.removeEventListener("abort", cancel);
			port1.close();
		}
		function cancel() {
			cleanup();
			reject(Error());
		}
		const timer = setTimeout(cancel, 10000);
		signal.addEventListener("abort", cancel, { once: true });
		port1.onmessage = ({ data }) => {
			cleanup();
			if (data instanceof Blob && data.type === "image/png" && data.size > 0 && data.size <= 64 * 1024 * 1024)
				resolve(data);
			else reject(Error());
		};
		port1.onmessageerror = cancel;
		try {
			target.postMessage("edikabe.vite.snapshot.v1", origin, [port2]);
		} catch {
			cancel();
		}
	});
}
export function png(source: HTMLImageElement, box: Box, limit = Infinity, marks: readonly Mark[] = []) {
	const canvas = document.createElement("canvas");
	const scale = Math.min(1, limit / Math.max(box.width, box.height));
	canvas.width = Math.max(1, Math.round(box.width * scale));
	canvas.height = Math.max(1, Math.round(box.height * scale));
	const ctx = canvas.getContext("2d");
	if (!ctx) throw Error();
	ctx.drawImage(source, box.x, box.y, box.width, box.height, 0, 0, canvas.width, canvas.height);
	if (marks.length) {
		ctx.scale(canvas.width / box.width, canvas.height / box.height);
		ctx.translate(-box.x, -box.y);
		paint(ctx, box, marks);
	}
	return new Promise<File>((resolve, reject) =>
		canvas.toBlob(
			(blob) =>
				blob ? resolve(new File([blob], `vite-${Date.now()}.png`, { type: "image/png" })) : reject(Error()),
			"image/png",
		),
	);
}
// Limit delivery to a single composer beside this preview, never a global editor.
export function destination(element: Element) {
	const session = element.closest("[data-coding-session]");
	const zones = session?.querySelectorAll<HTMLElement>("[data-attach-drop]");
	if (zones?.length !== 1) return;
	const fields = zones[0].querySelectorAll<HTMLElement>("[data-composer-field]");
	return fields.length === 1 ? fields[0] : undefined;
}
