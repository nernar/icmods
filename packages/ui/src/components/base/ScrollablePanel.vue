<template>
	<div class="scrollable-pane-wrapper">
		<div
			class="wrapper-wrapper"
			:class="{
				'top-fade': !scrollableAtTop && !props.disableScrolling,
				'bottom-fade': !scrollableAtBottom && !props.disableScrolling,
			}"
		>
			<div ref="scrollablePane" class="scrollable-pane" @scroll="onScroll">
				<slot />
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";

const props = withDefaults(
	defineProps<{
		disableScrolling?: boolean;
	}>(),
	{
		disableScrolling: false,
	},
);

const scrollableAtTop = ref(true);
const scrollableAtBottom = ref(false);
const scrollablePane = ref<HTMLElement | null>(null);
let resizeObserver: ResizeObserver | null = null;
onMounted(() => {
	resizeObserver = new ResizeObserver(function () {
		if (scrollablePane.value) {
			updateFade(
				scrollablePane.value.scrollTop,
				scrollablePane.value.offsetHeight,
				scrollablePane.value.scrollHeight,
			);
		}
	});
	if (scrollablePane.value) {
		resizeObserver.observe(scrollablePane.value);
	}
});
onUnmounted(() => {
	if (resizeObserver) {
		resizeObserver.disconnect();
	}
});
function updateFade(scrollTop: number, offsetHeight: number, scrollHeight: number) {
	scrollableAtBottom.value = Math.ceil(scrollTop + offsetHeight) >= scrollHeight;
	scrollableAtTop.value = scrollTop <= 0;
}
function onScroll(event: Event) {
	const target = event.target as HTMLElement | null;
	if (target) {
		updateFade(target.scrollTop, target.offsetHeight, target.scrollHeight);
	}
}
</script>

<style lang="scss" scoped>
.scrollable-pane-wrapper {
	display: flex;
	flex-direction: column;
	position: relative;
}

.wrapper-wrapper {
	flex-grow: 1;
	display: flex;
	overflow: hidden;
	position: relative;

	--_fade-height: 4rem;

	&.top-fade {
		mask-image: linear-gradient(transparent, rgb(0 0 0 / 100%) var(--_fade-height));
	}

	&.bottom-fade {
		mask-image: linear-gradient(rgb(0 0 0 / 100%) calc(100% - var(--_fade-height)), transparent 100%);
	}

	&.top-fade.bottom-fade {
		mask-image: linear-gradient(
			transparent,
			rgb(0 0 0 / 100%) var(--_fade-height),
			rgb(0 0 0 / 100%) calc(100% - var(--_fade-height)),
			transparent 100%
		);
	}
}
.scrollable-pane {
	display: flex;
	flex-direction: column;
	gap: 0.25rem;
	height: 100%;
	width: 100%;
	overflow-y: auto;
	overflow-x: hidden;
	position: relative;
}
</style>
