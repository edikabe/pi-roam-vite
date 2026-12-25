import { Button } from "@earendil-works/elanor-react";
import { useMessages } from "@earendil-works/pi-roam/v1/web";
import { type PointerEvent, type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { attach, type Box, destination, type Point, pixel, png, rectangle, snapshot } from "./capture.ts";
import { messages } from "./messages.ts";

export function Capture({ frame }: { frame: RefObject<HTMLDivElement | null> }) {
	const { t } = useMessages(messages);
	const [active, setActive] = useState(false);
	const [notice, setNotice] = useState<"captureFailed" | "attachFailed" | "captureAdded">();
	const [source, setSource] = useState("");
	const [saving, setSaving] = useState(false);
	const [ready, setReady] = useState(false);
	const [box, setBox] = useState<Box>();
	const [drawing, setDrawing] = useState(false);
	const origin = useRef<Point>(null);
	const image = useRef<HTMLImageElement>(null);
	const request = useRef<AbortController>(null);
	const field = useRef<HTMLElement | undefined>(undefined);
	const fileUrl = useRef("");
	const cleanup = useCallback(() => {
		request.current?.abort();
		if (fileUrl.current) URL.revokeObjectURL(fileUrl.current);
		fileUrl.current = "";
	}, []);
	useEffect(() => cleanup, [cleanup]);
	const close = useCallback(() => {
		cleanup();
		setActive(false);
		setSource("");
		setBox(undefined);
		setReady(false);
		setSaving(false);
		setDrawing(false);
		origin.current = null;
	}, [cleanup]);
	useEffect(() => {
		if (!active) return;
		const onEscape = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				event.preventDefault();
				event.stopPropagation();
				close();
			}
		};
		window.addEventListener("keydown", onEscape, true);
		return () => window.removeEventListener("keydown", onEscape, true);
	}, [active, close]);
	async function start() {
		const node = frame.current;
		const iframe = node?.querySelector("iframe");
		if (!node || !iframe) {
			setNotice("captureFailed");
			return;
		}
		field.current = destination(node);
		setNotice(undefined);
		const controller = new AbortController();
		request.current = controller;
		setActive(true);
		try {
			const blob = await snapshot(iframe, controller.signal);
			if (controller.signal.aborted) return;
			fileUrl.current = URL.createObjectURL(blob);
			setSource(fileUrl.current);
		} catch {
			if (!controller.signal.aborted) {
				close();
				setNotice("captureFailed");
			}
		}
	}
	function point(event: PointerEvent<HTMLCanvasElement>) {
		const img = image.current;
		if (!img || !ready) return;
		return pixel(
			{ x: event.clientX, y: event.clientY },
			event.currentTarget.getBoundingClientRect(),
			img.naturalWidth,
			img.naturalHeight,
		);
	}
	function move(event: PointerEvent<HTMLCanvasElement>) {
		const p = point(event);
		if (p && origin.current && event.currentTarget.hasPointerCapture(event.pointerId))
			setBox(rectangle(origin.current, p));
	}
	function begin(e: PointerEvent<HTMLCanvasElement>) {
		if (!e.isPrimary || e.button !== 0 || saving) return;
		const p = point(e);
		if (!p) return;
		e.currentTarget.setPointerCapture(e.pointerId);
		origin.current = p;
		setDrawing(true);
		if (box && image.current) {
			const radius = (14 * image.current.naturalWidth) / e.currentTarget.getBoundingClientRect().width;
			for (const x of [box.x, box.x + box.width])
				for (const y of [box.y, box.y + box.height])
					if (Math.hypot(p.x - x, p.y - y) < radius)
						origin.current = { x: 2 * box.x + box.width - x, y: 2 * box.y + box.height - y };
		}
		move(e);
	}
	async function confirm() {
		const img = image.current;
		const node = frame.current;
		const signal = request.current?.signal;
		if (!box || !img || !node || !signal || saving) return;
		setSaving(true);
		try {
			const file = await png(img, box);
			if (signal.aborted) return;
			if (!attach(node, field.current, file)) throw Error();
			close();
			setNotice("captureAdded");
		} catch {
			if (!signal.aborted) {
				setNotice("attachFailed");
				setSaving(false);
			}
		}
	}
	const img = image.current;
	const region =
		box && img && box.width > 2 && box.height > 2
			? {
					left: (100 * box.x) / img.naturalWidth,
					top: (100 * box.y) / img.naturalHeight,
					width: (100 * box.width) / img.naturalWidth,
					height: (100 * box.height) / img.naturalHeight,
				}
			: undefined;
	const below = region ? region.top + region.height : 0;
	return (
		<>
			<Button onClick={active ? close : start}>{active ? t("cancel") : t("selectArea")}</Button>
			{notice && <output>{t(notice)}</output>}
			{active &&
				frame.current &&
				createPortal(
					<div
						style={{
							position: "absolute",
							inset: 0,
							zIndex: 2,
							overflow: "hidden",
							borderRadius: 12,
							userSelect: "none",
							cursor: ready ? "crosshair" : "wait",
						}}
					>
						{source && (
							<img
								ref={image}
								alt={t("capturePreview")}
								src={source}
								draggable={false}
								style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
								onLoad={() => setReady(true)}
								onError={() => {
									close();
									setNotice("captureFailed");
								}}
							/>
						)}
						{region && (
							<div
								style={{
									position: "absolute",
									pointerEvents: "none",
									left: `${region.left}%`,
									top: `${region.top}%`,
									width: `${region.width}%`,
									height: `${region.height}%`,
									boxShadow: "0 0 0 100vmax #0009,inset 0 0 0 2px #38bdf8",
								}}
							>
								{["0%", "100%"].flatMap((left) =>
									["0%", "100%"].map((top) => (
										<span
											key={`${left}:${top}`}
											style={{
												position: "absolute",
												top,
												left,
												width: 10,
												height: 10,
												borderRadius: "50%",
												background: "#38bdf8",
												border: "1px solid white",
												transform: "translate(-50%,-50%)",
											}}
										/>
									)),
								)}
							</div>
						)}
						<canvas
							aria-label={t("dragArea")}
							style={{ position: "absolute", inset: 0, width: "100%", height: "100%", touchAction: "none" }}
							onPointerDown={begin}
							onPointerMove={move}
							onPointerUp={(e) => {
								if (e.isPrimary) {
									move(e);
									origin.current = null;
									setDrawing(false);
								}
							}}
							onPointerCancel={() => {
								origin.current = null;
								setDrawing(false);
							}}
						/>
						{!drawing && (
							<div
								style={{
									position: "absolute",
									background: "#161b26ee",
									color: "white",
									boxShadow: "0 2px 14px #0005",
									border: "1px solid #fff3",
									borderRadius: 12,
									display: "flex",
									gap: 8,
									alignItems: "center",
									padding: "6px 10px",
									cursor: "default",
									maxWidth: "96%",
									width: "max-content",
									boxSizing: "border-box",
									left: region ? `clamp(4px, ${region.left}% , max(4px, 100% - 255px))` : "50%",
									transform: region ? undefined : "translateX(-50%)",
									top: region ? `min(calc(${below}% + 8px),100% - 62px)` : "8px",
									pointerEvents: region ? "auto" : "none",
								}}
							>
								{region ? (
									<>
										<Button onClick={close}>{t("cancel")}</Button>
										<Button disabled={saving} onClick={confirm}>
											{t("addToChat")}
										</Button>
									</>
								) : (
									<small>{ready ? t("dragArea") : t("capturing")}</small>
								)}
							</div>
						)}
					</div>,
					frame.current,
				)}
		</>
	);
}
