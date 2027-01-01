<script lang="ts">
import type { RouteLocationRaw } from "vue-router";

export interface ContentCreator {
	name: string;
	type: "user" | "organization";
	id: string;
	link?: string | RouteLocationRaw;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	linkProps?: any;
}

export interface ContentProject {
	id: string;
	link?: string | RouteLocationRaw;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	linkProps?: any;
}

export interface ContentItem<T> {
	path: string;
	disabled: boolean;
	filename: string;
	data: T;

	icon?: string;
	title?: string;
	description?: string;
	project?: ContentProject;
	creator?: ContentCreator;

	version?: string;
	versionId?: string;
}
</script>
<script setup lang="ts" generic="T">
import AutoLink from "../base/AutoLink.vue";
import Avatar from "../base/Avatar.vue";
import Checkbox from "../base/Checkbox.vue";
import { defineMessages, useVIntl } from "@vintl/vintl";

const { formatMessage } = useVIntl();

const messages = defineMessages({
	by: {
		id: "omorphia.component.content_list_item.by",
		defaultMessage: "by {name}",
	},
});

withDefaults(
	defineProps<{
		item: ContentItem<T>;
		last?: boolean;
	}>(),
	{
		last: false,
	},
);

const model = defineModel<boolean>({ default: false });
</script>
<template>
	<div
		class="border-b-button-bg relative grid h-[64px] grid-cols-[min-content,minmax(0,1fr),auto] items-center gap-3 border-0 border-solid p-2"
		:class="{ 'border-b-[1px]': !last }"
	>
		<Checkbox v-model="model" :description="``" class="select-checkbox" />
		<div class="text-contrast flex min-w-0 items-center gap-2 font-medium" :class="{ 'opacity-50': item.disabled }">
			<AutoLink
				:to="item.project?.link ?? ''"
				tabindex="-1"
				class="shrink-0"
				v-bind="item.project?.linkProps ?? {}"
			>
				<Avatar :src="item.icon ?? ''" :class="{ grayscale: item.disabled }" size="48px" />
			</AutoLink>
			<div class="flex min-w-0 flex-1 flex-col">
				<div class="line-clamp-1 overflow-hidden text-ellipsis whitespace-nowrap">
					<AutoLink :to="item.project?.link ?? ''" v-bind="item.project?.linkProps ?? {}">
						<span class="text-contrast" :class="{ 'line-through': item.disabled }">
							{{ item.title ?? item.filename }}
						</span>
					</AutoLink>
					<AutoLink
						v-if="item.creator && item.creator.name"
						:to="item.creator.link ?? ''"
						v-bind="item.creator.linkProps ?? {}"
					>
						<span class="text-secondary font-normal">
							{{ " " + formatMessage(messages.by, { name: item.creator.name }) }}
						</span>
					</AutoLink>
				</div>
				<div v-if="item.description" class="text-secondary line-clamp-1 overflow-hidden text-ellipsis text-xs">
					{{ item.description }}
				</div>
			</div>
		</div>
		<div class="flex shrink-0 items-center justify-end gap-1">
			<slot name="actions" :item="item" />
		</div>
	</div>
</template>
