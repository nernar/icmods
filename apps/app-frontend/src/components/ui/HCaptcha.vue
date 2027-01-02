<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useTheming } from "@/store/theme.js";

const HCAPTCHA_SITEKEY = "41468818-ab70-47ba-9968-0e209aae2540";
const HCAPTCHA_SCRIPT_SRC = "https://js.hcaptcha.com/1/api.js?render=explicit";
const CHALLENGE_IFRAME_SELECTOR = 'iframe[src*="hcaptcha.com"][src*="frame=challenge"]';
const POPUP_MARGIN_PX = 8;
const MIN_POPUP_SCALE = 0.35;

const token = defineModel({ type: String, default: "" });
const emit = defineEmits(["error"]);

const themeStore = useTheming();
const container = ref(null);
const widgetId = ref(null);

let bodyObserver = null;
let frameObserver = null;
let safeAreaProbe = null;
let fitRafId = 0;
const observedFrames = new Set();
const trackedPopups = new Set();
const trackedArrows = new Set();

const captchaTheme = computed(() => {
	if (themeStore.selectedTheme === "light") return "light";
	if (themeStore.selectedTheme === "system" && typeof document !== "undefined") {
		return document.documentElement.classList.contains("light-mode") ? "light" : "dark";
	}
	return "dark";
});

function loadScript() {
	if (typeof window === "undefined") return Promise.reject(new Error("No window"));
	if (window.hcaptcha) return Promise.resolve();
	if (window.__icmodsHCaptchaPromise) return window.__icmodsHCaptchaPromise;

	window.__icmodsHCaptchaPromise = new Promise((resolve, reject) => {
		const existing = document.querySelector(`script[src^="${HCAPTCHA_SCRIPT_SRC}"]`);
		if (existing) {
			existing.addEventListener("load", () => resolve(), { once: true });
			existing.addEventListener("error", () => reject(new Error("hCaptcha failed to load")), {
				once: true,
			});
			return;
		}
		const script = document.createElement("script");
		script.src = HCAPTCHA_SCRIPT_SRC;
		script.async = true;
		script.defer = true;
		script.onload = () => resolve();
		script.onerror = () => {
			window.__icmodsHCaptchaPromise = null;
			reject(new Error("hCaptcha failed to load"));
		};
		document.head.appendChild(script);
	});
	return window.__icmodsHCaptchaPromise;
}

function renderWidget() {
	if (!container.value || !window.hcaptcha) return;
	if (widgetId.value !== null) return;
	widgetId.value = window.hcaptcha.render(container.value, {
		sitekey: HCAPTCHA_SITEKEY,
		theme: captchaTheme.value,
		callback: (newToken) => {
			token.value = newToken;
		},
		"expired-callback": () => {
			token.value = "";
		},
		"error-callback": () => {
			token.value = "";
			emit("error", "captcha");
		},
	});
}

function ensureSafeAreaProbe() {
	if (safeAreaProbe || typeof document === "undefined") return safeAreaProbe;
	const el = document.createElement("div");
	el.setAttribute("aria-hidden", "true");
	el.style.position = "fixed";
	el.style.visibility = "hidden";
	el.style.pointerEvents = "none";
	el.style.width = "0";
	el.style.height = "0";
	el.style.top = "var(--safe-area-top, env(safe-area-inset-top, 0px))";
	el.style.right = "var(--safe-area-right, env(safe-area-inset-right, 0px))";
	el.style.bottom = "var(--safe-area-bottom, env(safe-area-inset-bottom, 0px))";
	el.style.left = "var(--safe-area-left, env(safe-area-inset-left, 0px))";
	document.body.appendChild(el);
	safeAreaProbe = el;
	return el;
}

function readSafeAreaInsets() {
	const probe = ensureSafeAreaProbe();
	if (!probe) return { top: 0, right: 0, bottom: 0, left: 0 };
	const style = window.getComputedStyle(probe);
	return {
		top: Number.parseFloat(style.top) || 0,
		right: Number.parseFloat(style.right) || 0,
		bottom: Number.parseFloat(style.bottom) || 0,
		left: Number.parseFloat(style.left) || 0,
	};
}

function findChallengePopup(iframe) {
	let candidate = iframe.parentElement;
	let node = iframe.parentElement;
	while (node && node !== document.body) {
		const style = window.getComputedStyle(node);
		const isPositioned = style.position === "fixed" || style.position === "absolute";
		const hasFullViewportSibling = Array.from(node.children).some((child) => {
			if (child.contains(iframe)) return false;
			const childStyle = window.getComputedStyle(child);
			if (childStyle.position !== "fixed" && childStyle.position !== "absolute") return false;
			return child.offsetWidth >= window.innerWidth - 4 && child.offsetHeight >= window.innerHeight - 4;
		});
		if (hasFullViewportSibling) {
			break;
		}
		if (isPositioned) {
			candidate = node;
		}
		node = node.parentElement;
	}
	return candidate;
}

function clearPopupFit(popup) {
	popup.classList.remove("icmods-hcaptcha-fit");
	popup.style.removeProperty("--icmods-hc-scale");
	popup.style.removeProperty("--icmods-hc-center-x");
	popup.style.removeProperty("--icmods-hc-center-y");
	for (const arrow of Array.from(trackedArrows)) {
		if (popup.contains(arrow)) {
			arrow.classList.remove("icmods-hcaptcha-arrow-hidden");
			trackedArrows.delete(arrow);
		}
	}
	trackedPopups.delete(popup);
}

function observeFrameElement(el) {
	if (!frameObserver || !el || observedFrames.has(el)) return;
	observedFrames.add(el);
	frameObserver.observe(el, {
		attributes: true,
		attributeFilter: ["style", "width", "height"],
	});
}

function fitChallengePopups(fromResize = false) {
	if (typeof document === "undefined") return;
	const iframes = document.querySelectorAll(CHALLENGE_IFRAME_SELECTOR);
	const insets = readSafeAreaInsets();
	const availW = Math.max(120, window.innerWidth - insets.left - insets.right - POPUP_MARGIN_PX * 2);
	const availH = Math.max(120, window.innerHeight - insets.top - insets.bottom - POPUP_MARGIN_PX * 2);
	const centerX = insets.left + POPUP_MARGIN_PX + availW / 2;
	const centerY = insets.top + POPUP_MARGIN_PX + availH / 2;

	for (const popup of Array.from(trackedPopups)) {
		if (!popup.isConnected) {
			trackedPopups.delete(popup);
		}
	}

	for (const iframe of iframes) {
		const popup = findChallengePopup(iframe);
		if (!popup) continue;
		observeFrameElement(iframe);
		observeFrameElement(popup);
		if (popup.parentElement && popup.parentElement !== document.body) {
			observeFrameElement(popup.parentElement);
		}

		const popupStyle = window.getComputedStyle(popup);
		const outerStyle =
			popup.parentElement && popup.parentElement !== document.body
				? window.getComputedStyle(popup.parentElement)
				: null;
		const isHidden =
			popupStyle.display === "none" ||
			popupStyle.visibility === "hidden" ||
			popupStyle.opacity === "0" ||
			outerStyle?.display === "none" ||
			outerStyle?.visibility === "hidden" ||
			outerStyle?.opacity === "0";
		if (isHidden) {
			clearPopupFit(popup);
			continue;
		}

		const rawW = Math.max(popup.offsetWidth, iframe.offsetWidth);
		const rawH = Math.max(popup.offsetHeight, iframe.offsetHeight);
		if (rawW <= 40 || rawH <= 40) continue;

		const alreadyFitted = popup.classList.contains("icmods-hcaptcha-fit");
		const scale = Math.max(MIN_POPUP_SCALE, Math.min(1, availW / rawW, availH / rawH));
		const needsScale = scale < 1;

		let overflowsViewport = false;
		if (!needsScale && (!alreadyFitted || fromResize)) {
			if (fromResize && alreadyFitted) {
				clearPopupFit(popup);
			}
			const rect = popup.getBoundingClientRect();
			overflowsViewport =
				rect.top < insets.top + POPUP_MARGIN_PX ||
				rect.bottom > window.innerHeight - insets.bottom - POPUP_MARGIN_PX ||
				rect.left < insets.left + POPUP_MARGIN_PX ||
				rect.right > window.innerWidth - insets.right - POPUP_MARGIN_PX;
		}

		if (needsScale || overflowsViewport || (alreadyFitted && !fromResize)) {
			const scaleValue = scale.toFixed(4);
			const centerXValue = `${Math.round(centerX)}px`;
			const centerYValue = `${Math.round(centerY)}px`;
			if (!popup.classList.contains("icmods-hcaptcha-fit")) {
				popup.classList.add("icmods-hcaptcha-fit");
			}
			if (popup.style.getPropertyValue("--icmods-hc-scale") !== scaleValue) {
				popup.style.setProperty("--icmods-hc-scale", scaleValue);
			}
			if (popup.style.getPropertyValue("--icmods-hc-center-x") !== centerXValue) {
				popup.style.setProperty("--icmods-hc-center-x", centerXValue);
			}
			if (popup.style.getPropertyValue("--icmods-hc-center-y") !== centerYValue) {
				popup.style.setProperty("--icmods-hc-center-y", centerYValue);
			}
			for (const child of popup.children) {
				if (child.contains(iframe)) continue;
				if (child.offsetWidth <= 24 && child.offsetHeight <= 24) {
					if (!child.classList.contains("icmods-hcaptcha-arrow-hidden")) {
						child.classList.add("icmods-hcaptcha-arrow-hidden");
					}
					trackedArrows.add(child);
				}
			}
			trackedPopups.add(popup);
		} else if (alreadyFitted) {
			clearPopupFit(popup);
		}
	}
}

function schedulePopupFit(fromResize = false) {
	if (fitRafId) cancelAnimationFrame(fitRafId);
	fitRafId = requestAnimationFrame(() => {
		fitRafId = 0;
		fitChallengePopups(fromResize);
	});
}

function handleViewportChange() {
	schedulePopupFit(true);
}

function startChallengeObserver() {
	if (typeof MutationObserver === "undefined" || typeof document === "undefined") return;
	frameObserver = new MutationObserver(() => schedulePopupFit(false));
	bodyObserver = new MutationObserver(() => schedulePopupFit(false));
	bodyObserver.observe(document.body, { childList: true, subtree: true });
	window.addEventListener("resize", handleViewportChange);
	window.addEventListener("orientationchange", handleViewportChange);
	schedulePopupFit(false);
}

function stopChallengeObserver() {
	if (fitRafId) {
		cancelAnimationFrame(fitRafId);
		fitRafId = 0;
	}
	if (bodyObserver) {
		bodyObserver.disconnect();
		bodyObserver = null;
	}
	if (frameObserver) {
		frameObserver.disconnect();
		frameObserver = null;
	}
	observedFrames.clear();
	window.removeEventListener("resize", handleViewportChange);
	window.removeEventListener("orientationchange", handleViewportChange);
	for (const popup of Array.from(trackedPopups)) {
		clearPopupFit(popup);
	}
	for (const arrow of Array.from(trackedArrows)) {
		arrow.classList.remove("icmods-hcaptcha-arrow-hidden");
	}
	trackedArrows.clear();
	if (safeAreaProbe) {
		safeAreaProbe.remove();
		safeAreaProbe = null;
	}
}

let mounted = true;
onMounted(async () => {
	startChallengeObserver();
	try {
		await loadScript();
		if (mounted) {
			renderWidget();
		}
	} catch {
		if (mounted) {
			emit("error", "load");
		}
	}
});

onBeforeUnmount(() => {
	mounted = false;
	stopChallengeObserver();
	if (widgetId.value !== null && window.hcaptcha?.remove) {
		try {
			window.hcaptcha.remove(widgetId.value);
		} catch {
			// Ignore cleanup errors
		}
		widgetId.value = null;
	}
});

defineExpose({
	reset: () => {
		token.value = "";
		if (widgetId.value !== null && window.hcaptcha?.reset) {
			try {
				window.hcaptcha.reset(widgetId.value);
			} catch {
				// Ignore reset errors
			}
		}
	},
});
</script>

<template>
	<div ref="container" class="h-captcha-box" />
</template>

<style scoped lang="scss">
.h-captcha-box {
	display: flex;
	justify-content: center;
	min-height: 78px;
	overflow: hidden;
	border-radius: var(--radius-md);
}
</style>

<style lang="scss">
.icmods-hcaptcha-fit {
	position: fixed !important;
	left: var(--icmods-hc-center-x, 50%) !important;
	top: var(--icmods-hc-center-y, 50%) !important;
	right: auto !important;
	bottom: auto !important;
	margin: 0 !important;
	transform: translate(-50%, -50%) scale(var(--icmods-hc-scale, 1)) !important;
	transform-origin: center center !important;
	max-width: none !important;
	max-height: none !important;
}

.icmods-hcaptcha-arrow-hidden {
	display: none !important;
}
</style>
