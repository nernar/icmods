<script setup lang="ts">
import { type Component, ref } from "vue";
import { useVIntl, type MessageDescriptor } from "@vintl/vintl";

const { formatMessage } = useVIntl();

export type Tab<Props> = {
	name: MessageDescriptor;
	icon: Component;
	content: Component<Props>;
	props?: Props;
};

defineProps<{
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	tabs: Tab<any>[];
}>();

const selectedTab = ref(0);

function setTab(index: number) {
	selectedTab.value = index;
}

defineExpose({ selectedTab, setTab });
</script>
<template>
	<div class="flex min-h-0 max-w-full flex-col gap-4 md:grid md:grid-cols-[auto_1fr] md:gap-0">
		<div
			class="border-divider flex min-w-0 flex-row gap-1 overflow-x-auto border-0 border-b-[1px] border-solid pb-2 md:min-w-[200px] md:flex-col md:overflow-x-visible md:border-b-0 md:border-r-[1px] md:pb-0 md:pr-4"
		>
			<button
				v-for="(tab, index) in tabs"
				:key="index"
				:class="`flex cursor-pointer items-center gap-2 text-nowrap rounded-xl border-none px-4 py-2 text-left font-semibold transition-all active:scale-[0.97] ${selectedTab === index ? 'bg-button-bgSelected text-button-textSelected' : 'text-button-text hover:bg-button-bg hover:text-contrast bg-transparent'}`"
				@click="() => (selectedTab = index)"
			>
				<component :is="tab.icon" class="h-4 w-4" />
				<span>{{ formatMessage(tab.name) }}</span>
			</button>

			<slot name="footer" />
		</div>
		<div
			class="h-auto max-h-[calc(100vh-8rem)] min-h-[240px] w-full max-w-full overflow-y-auto px-1 md:h-[min(560px,calc(100vh-8rem))] md:w-[600px] md:px-4"
		>
			<component :is="tabs[selectedTab].content" v-bind="tabs[selectedTab].props ?? {}" />
		</div>
	</div>
</template>
