<template>
	<div class="button-base bg-bg-raised group flex gap-3 rounded-xl p-4">
		<div class="icon">
			<Avatar :src="project.icon_url" size="96px" class="search-icon" />
		</div>
		<div class="flex flex-col gap-2 overflow-hidden">
			<div class="no-wrap gap-2 overflow-hidden text-ellipsis">
				<span class="text-contrast m-0 text-lg font-extrabold leading-none">{{ project.title }}</span>
				<span v-if="project.author" class="text-secondary">
					{{ " " + formatMessage(messages.by) }} {{ project.author }}
				</span>
			</div>
			<div class="m-0 line-clamp-2">
				{{ project.description }}
			</div>
			<div class="no-wrap mt-auto flex items-center gap-1">
				<TagsIcon class="h-4 w-4 shrink-0" />
				<div
					v-for="tag in categories"
					:key="tag"
					class="text-secondary bg-button-bg flex gap-1 rounded-md px-[0.375rem] py-0.5 text-sm font-semibold"
				>
					{{ formatLocalizedCategory(formatMessage, tag) }}
				</div>
			</div>
		</div>
		<div class="ml-auto flex shrink-0 flex-col items-end gap-2">
			<div class="flex items-center gap-2">
				<DownloadIcon class="shrink-0" />
				<span>
					{{ formatNumber(project.downloads) }}
					<span class="text-secondary">{{ formatMessage(messages.downloads) }}</span>
				</span>
			</div>
			<div class="flex items-center gap-2">
				<HeartIcon class="shrink-0" />
				<span>
					{{ formatNumber(project.follows ?? project.followers) }}
					<span class="text-secondary">{{ formatMessage(messages.followers) }}</span>
				</span>
			</div>
			<div class="relative mt-auto">
				<div
					:class="{
						'transition-all group-focus-within:scale-95 group-focus-within:opacity-0 group-hover:-translate-y-3 group-hover:scale-95 group-hover:opacity-0':
							$slots.actions,
					}"
					class="flex items-center gap-2"
				>
					<HistoryIcon class="shrink-0" />
					<span>
						<span class="text-secondary">{{ formatMessage(messages.updated) }}</span>
						{{ formatRelativeTime(project.date_modified ?? project.updated) }}
					</span>
				</div>
				<div
					class="absolute bottom-0 right-0 w-fit translate-y-3 scale-95 opacity-0 transition-all group-focus-within:scale-100 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100"
				>
					<slot name="actions" />
				</div>
			</div>
		</div>
	</div>
</template>

<script setup>
import { TagsIcon, DownloadIcon, HeartIcon, HistoryIcon } from "@icmods/assets";
import Avatar from "../base/Avatar.vue";
import { formatNumber } from "@icmods/utils";
import { formatLocalizedCategory } from "../../utils/search";
import { useDateFormat } from "../../utils/date";
import { defineMessages, useVIntl } from "@vintl/vintl";

const { formatMessage } = useVIntl();
const { formatRelativeTime } = useDateFormat();

const messages = defineMessages({
	by: {
		id: "omorphia.component.project_card.by",
		defaultMessage: "by",
	},
	downloads: {
		id: "omorphia.component.new_project_card.downloads",
		defaultMessage: "downloads",
	},
	followers: {
		id: "omorphia.component.new_project_card.followers",
		defaultMessage: "followers",
	},
	updated: {
		id: "omorphia.component.project_card.updated",
		defaultMessage: "Updated",
	},
});

defineProps({
	project: {
		type: Object,
		required: true,
	},
	categories: {
		type: Array,
		required: true,
	},
});
</script>
