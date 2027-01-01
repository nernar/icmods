<script setup lang="ts">
import { computed } from "vue";
import CluelessZorix from "../../assets/zorix/clueless.webp";
import ExhaustedZorix from "../../assets/zorix/exhausted.webp";
import SternZorix from "../../assets/zorix/stern.webp";

type MascotMood = "clueless" | "exhausted" | "stern";

const MASCOT_IMAGES: Record<MascotMood, string> = {
	clueless: CluelessZorix,
	exhausted: ExhaustedZorix,
	stern: SternZorix,
};

const props = withDefaults(
	defineProps<{
		message?: string;
		mood?: MascotMood;
		image?: string;
	}>(),
	{
		message: "",
		mood: "clueless",
		image: undefined,
	},
);

const mascotSrc = computed(() => props.image ?? MASCOT_IMAGES[props.mood] ?? CluelessZorix);
</script>

<template>
	<div class="mx-auto mt-6 flex w-full max-w-[48rem] flex-col items-center justify-center">
		<div class="top-box w-full overflow-hidden pt-2">
			<div
				class="mx-auto flex w-full max-w-[34rem] flex-col items-center justify-center gap-4 px-4 text-center sm:flex-row sm:gap-6 sm:text-left"
			>
				<div class="relative h-28 w-28 shrink-0 sm:self-end">
					<img
						:src="mascotSrc"
						class="pointer-events-none absolute bottom-0 left-1/2 z-0 h-28 w-auto max-w-none -translate-x-1/2 select-none"
						alt=""
					/>
				</div>
				<span class="mascot-text text-contrast relative z-10 text-xl font-bold">
					<slot name="message">{{ message }}</slot>
				</span>
			</div>
		</div>
		<div class="top-box-divider"></div>
		<div v-if="$slots.default" class="flex flex-wrap items-center justify-center gap-4 py-4 sm:gap-6">
			<slot />
		</div>
	</div>
</template>

<style scoped lang="scss">
.top-box {
	background-image: radial-gradient(50% 100% at 50% 100%, rgba(23, 129, 169, 0.28) 10%, #ffffff00 100%);
}

.mascot-text {
	text-shadow:
		0 1px 10px var(--color-bg),
		0 0 18px var(--color-bg);
}

.top-box-divider {
	background-image: linear-gradient(90deg, #ffffff00 0%, #1781a9 50%, #ffffff00 100%);
	width: 100%;
	height: 1px;
}
</style>
