const options = new URLSearchParams(location.search);
const french = (options.get("lang") || navigator.language).startsWith("fr");
const root = document.documentElement;
root.lang = french ? "fr" : "en";
for (const el of document.querySelectorAll("[data-en]")) el.textContent = el.dataset[root.lang];

const theme = document.querySelector("#theme");
function setNight(night) {
	root.toggleAttribute("data-night", night);
	theme.textContent = night ? (french ? "Vue de jour" : "Day view") : theme.dataset[root.lang];
}
setNight(options.get("theme") === "night");
theme.addEventListener("click", () => setNight(!root.hasAttribute("data-night")));
const save = document.querySelector("#save");
save.addEventListener("click", () => {
	const saved = save.getAttribute("aria-pressed") !== "true";
	save.setAttribute("aria-pressed", String(saved));
	save.textContent = saved ? (french ? "Enregistré ✓" : "Saved ✓") : save.dataset[root.lang];
});
const route = document.querySelector("dialog");
document.querySelector("#open").addEventListener("click", () => route.showModal());
document.querySelector("#close").addEventListener("click", () => route.close());

// The mountains fill any aspect ratio, but the sun should always be round.
const sun = document.querySelector("#sun");
new ResizeObserver(
	([
		{
			contentRect: { width, height },
		},
	]) => {
		if (!width || !height) return;
		const radius = Math.min(width * 0.095, height * 0.17);
		sun.setAttribute("rx", String((radius * 960) / width));
		sun.setAttribute("ry", String((radius * 420) / height));
	},
).observe(document.querySelector(".landscape"));

function shape(parent, tag, attrs) {
	const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
	for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
	document.querySelector(parent).append(el);
}
for (let i = 0; i < 36; i++) {
	const x = 660 + i * 9;
	const y = 315 - (x - 660) * 0.33;
	const h = 18 + Math.sin(i * 121) ** 2 * (x - 650) * 0.32;
	shape("#pines", "path", {
		transform: `translate(${x} ${y}) scale(${h / 100})`,
		d: "M0 -100 -14 -49 -8 -51 -21 -16 -12 -20 -25 6 25 6 12 -20 21 -16 8 -51 14 -49Z",
	});
	shape("#stars", "circle", { cx: (i * 197) % 955, cy: 5 + ((i * 109) % 130), r: 0.8 + (i % 3) * 0.4 });
}
