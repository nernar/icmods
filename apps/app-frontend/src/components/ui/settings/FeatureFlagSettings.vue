<script setup lang="ts">
import { Toggle } from "@icmods/ui";
import { useTheming } from "@/store/state";
import { ref, watch } from "vue";
import { get, set } from "@/helpers/settings";
import { useVIntl, defineMessages } from "@vintl/vintl";

const { formatMessage } = useVIntl();

const flagMessages = defineMessages({
	project_background: {
		id: "settings.feature-flags.project-background",
		defaultMessage: "Project background",
	},
	page_path: {
		id: "settings.feature-flags.page-path",
		defaultMessage: "Page path",
	},
});

const themeStore = useTheming();
const featureFlags = themeStore.featureFlags as Record<string, boolean>;

const settings = ref(await get());
if (!settings.value.feature_flags) {
	settings.value.feature_flags = {};
}
const options = ref(["project_background", "page_path"] as const);

function getStoreValue(key: string) {
	return featureFlags[key] ?? false;
}

function setStoreValue(key: string, value: boolean) {
	featureFlags[key] = value;
	settings.value.feature_flags = settings.value.feature_flags || {};
	settings.value.feature_flags[key] = value;
}

watch(
	settings,
	async () => {
		await set(settings.value);
	},
	{ deep: true },
);
</script>
<template>
	<div v-for="option in options" :key="option" class="mt-4 flex items-center justify-between">
		<div>
			<h2 class="text-contrast m-0 text-lg font-extrabold">
				{{ flagMessages[option] ? formatMessage(flagMessages[option]) : option }}
			</h2>
		</div>

		<Toggle
			:id="`feature-flag-${option}`"
			:model-value="getStoreValue(option)"
			:checked="getStoreValue(option)"
			@update:model-value="() => setStoreValue(option, !getStoreValue(option))"
		/>
	</div>
</template>
