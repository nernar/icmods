<template>
	<RouterLink
		v-if="typeof to === 'string'"
		:to="to"
		v-bind="$attrs"
		draggable="false"
		:class="{
			'router-link-active': isPrimary && isPrimary(route),
			'subpage-active': isSubpage && isSubpage(route),
		}"
		class="hover:bg-button-bg hover:text-contrast flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-transparent text-2xl transition-all"
	>
		<slot />
	</RouterLink>
	<button
		v-else
		v-bind="$attrs"
		class="button-animation text-primary hover:bg-button-bg hover:text-contrast flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-xl border-none bg-transparent text-2xl transition-all"
		@click="to"
	>
		<slot />
	</button>
</template>

<script setup lang="ts">
import type { RouteLocationNormalizedLoaded } from "vue-router";
import { RouterLink, useRoute } from "vue-router";

const route = useRoute();

type RouteFunction = (route: RouteLocationNormalizedLoaded) => boolean;

defineProps<{
	to: (() => void) | string;
	isPrimary?: RouteFunction;
	isSubpage?: RouteFunction;
	highlightOverride?: boolean;
}>();

defineOptions({
	inheritAttrs: false,
});
</script>

<style lang="scss" scoped>
.router-link-active {
	@apply text-contrast bg-brand-highlight;

	:deep(svg) {
		color: var(--color-brand);
	}
}

.subpage-active {
	@apply text-contrast bg-button-bg;
}
</style>
