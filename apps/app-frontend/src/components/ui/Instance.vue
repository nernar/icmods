<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import { useVIntl, defineMessages } from "@vintl/vintl";
import { DownloadIcon, PlayIcon, SpinnerIcon, StopCircleIcon, TimerIcon } from "@icmods/assets";
import { Avatar, ButtonStyled, useDateFormat } from "@icmods/ui";
import { finish_install, kill, run } from "@/helpers/profile";
import { get_by_profile_path } from "@/helpers/process";
import { process_listener } from "@/helpers/events";
import { handleError } from "@/store/state.js";
import { getInstanceSlug, pathToUrl } from "@/helpers/utils";
import { showProfileInFolder } from "@/helpers/intents";
import { handleSevereError } from "@/store/error.js";
import { trackEvent } from "@/helpers/analytics";
const { formatMessage } = useVIntl();
const { formatRelativeTime } = useDateFormat();

const messages = defineMessages({
	modCardAlt: {
		id: "instance.card.alt",
		defaultMessage: "Mod card",
	},
	stop: {
		id: "instance.card.stop",
		defaultMessage: "Stop",
	},
	loading: {
		id: "instance.card.loading",
		defaultMessage: "Modpack is loading...",
	},
	installing: {
		id: "instance.card.installing",
		defaultMessage: "Installing...",
	},
	play: {
		id: "instance.card.play",
		defaultMessage: "Play",
	},
	repair: {
		id: "instance.card.repair",
		defaultMessage: "Repair",
	},
	played: {
		id: "instance.card.played",
		defaultMessage: "Played {time}",
	},
	byAuthor: {
		id: "instance.card.by-author",
		defaultMessage: "by {author}",
	},
});

const props = defineProps({
	instance: {
		type: Object,
		default() {
			return {};
		},
	},
	compact: {
		type: Boolean,
		default: false,
	},
	first: {
		type: Boolean,
		default: false,
	},
});

const playing = ref(false);
const loading = ref(false);
const modLoading = computed(
	() => loading.value || currentEvent.value === "installing" || (currentEvent.value === "launched" && !playing.value),
);
const installing = computed(() => props.instance.install_stage.includes("installing"));
const installed = computed(() => props.instance.install_stage === "installed");

const router = useRouter();

const seeInstance = async () => {
	await router.push(`/instance/${encodeURIComponent(getInstanceSlug(props.instance.path))}`);
};

const checkProcess = async () => {
	const runningProcesses = await get_by_profile_path(props.instance.path).catch(handleError);

	playing.value = runningProcesses.length > 0;
};

const play = async (e, context) => {
	e?.stopPropagation();
	loading.value = true;
	await run(props.instance.path)
		.catch((err) => handleSevereError(err, { profilePath: props.instance.path }))
		.finally(() => {
			trackEvent("InstancePlay", {
				loader: props.instance.loader,
				game_version: props.instance.game_version,
				source: context,
			});
		});
	loading.value = false;
};

const stop = async (e, context) => {
	e?.stopPropagation();
	playing.value = false;

	await kill(props.instance.path).catch(handleError);

	trackEvent("InstanceStop", {
		loader: props.instance.loader,
		game_version: props.instance.game_version,
		source: context,
	});
};

const repair = async (e) => {
	e?.stopPropagation();

	await finish_install(props.instance);
};

const openFolder = async () => {
	await showProfileInFolder(props.instance.path);
};

const addContent = async () => {
	await router.push({
		path: `/browse/${props.instance.loader === "vanilla" ? "datapack" : "mod"}`,
		query: { i: props.instance.path },
	});
};

defineExpose({
	play,
	stop,
	seeInstance,
	openFolder,
	addContent,
	instance: props.instance,
});

const currentEvent = ref(null);

const unlisten = process_listener((e) => {
	if (e.profile_path_id === props.instance.path) {
		currentEvent.value = e.event;
		if (e.event === "finished") {
			playing.value = false;
		}
	}
});

onMounted(() => checkProcess());
onUnmounted(() => unlisten());
</script>

<template>
	<template v-if="compact">
		<div
			class="card-shadow bg-bg-raised grid cursor-pointer grid-cols-[auto_1fr_auto] gap-2 rounded-xl p-3 pl-4 transition-all hover:brightness-90"
			@click="seeInstance"
			@mouseenter="checkProcess"
		>
			<Avatar
				size="48px"
				:src="instance.icon_path ? pathToUrl(instance.icon_path) : null"
				:tint-by="instance.path"
				:alt="formatMessage(messages.modCardAlt)"
			/>
			<div class="text-contrast flex h-full items-center font-bold leading-normal">
				<span class="line-clamp-2">{{ instance.name }}</span>
			</div>
			<div class="flex items-center">
				<ButtonStyled v-if="playing" color="red" circular @mousehover="checkProcess">
					<button v-tooltip="formatMessage(messages.stop)" @click="(e) => stop(e, 'InstanceCard')">
						<StopCircleIcon />
					</button>
				</ButtonStyled>
				<ButtonStyled v-else-if="modLoading" color="standard" circular>
					<button v-tooltip="formatMessage(messages.loading)" disabled>
						<SpinnerIcon class="animate-spin" />
					</button>
				</ButtonStyled>
				<ButtonStyled v-else :color="first ? 'brand' : 'standard'" circular>
					<button
						v-tooltip="formatMessage(messages.play)"
						@click="(e) => play(e, 'InstanceCard')"
						@mousehover="checkProcess"
					>
						<!-- Translate for optical centering -->
						<PlayIcon class="translate-x-[1px]" />
					</button>
				</ButtonStyled>
			</div>
			<div class="text-secondary col-span-3 flex items-center gap-1 font-semibold">
				<TimerIcon />
				<span class="text-sm">
					{{ formatMessage(messages.played, { time: formatRelativeTime(instance.last_played) }) }}
				</span>
			</div>
		</div>
	</template>
	<div v-else>
		<div
			class="button-base bg-bg-raised group flex gap-3 rounded-xl p-4"
			@click="seeInstance"
			@mouseenter="checkProcess"
		>
			<div class="relative flex items-center justify-center">
				<Avatar
					size="48px"
					:src="instance.icon_path ? pathToUrl(instance.icon_path) : null"
					:tint-by="instance.path"
					:alt="formatMessage(messages.modCardAlt)"
					:class="`transition-all ${modLoading || installing ? `scale-[0.85] brightness-[0.25]` : `group-hover:brightness-75`}`"
				/>
				<div class="absolute inset-0 flex items-center justify-center">
					<ButtonStyled v-if="playing" size="large" color="red" circular>
						<button
							v-tooltip="formatMessage(messages.stop)"
							:class="{ 'scale-100 opacity-100': playing }"
							class="card-shadow origin-bottom scale-75 opacity-0 transition-all"
							@click="(e) => stop(e, 'InstanceCard')"
							@mousehover="checkProcess"
						>
							<StopCircleIcon />
						</button>
					</ButtonStyled>
					<SpinnerIcon
						v-else-if="modLoading || installing"
						v-tooltip="modLoading ? formatMessage(messages.loading) : formatMessage(messages.installing)"
						class="h-8 w-8 animate-spin"
						tabindex="-1"
					/>
					<ButtonStyled v-else-if="!installed" size="large" color="brand" circular>
						<button
							v-tooltip="formatMessage(messages.repair)"
							class="card-shadow origin-bottom scale-75 opacity-0 transition-all group-focus-within:scale-100 group-focus-within:opacity-100 group-hover:scale-100 group-hover:opacity-100"
							@click="(e) => repair(e)"
						>
							<DownloadIcon />
						</button>
					</ButtonStyled>
					<ButtonStyled v-else size="large" color="brand" circular>
						<button
							v-tooltip="formatMessage(messages.play)"
							class="card-shadow origin-bottom scale-75 opacity-0 transition-all group-focus-within:scale-100 group-focus-within:opacity-100 group-hover:scale-100 group-hover:opacity-100"
							@click="(e) => play(e, 'InstanceCard')"
							@mousehover="checkProcess"
						>
							<PlayIcon class="translate-x-[2px]" />
						</button>
					</ButtonStyled>
				</div>
			</div>
			<div class="flex flex-col justify-center gap-1">
				<p class="text-md text-contrast m-0 line-clamp-1 font-bold leading-tight">
					{{ instance.name }}
				</p>
				<span v-if="instance.author" class="text-secondary text-sm font-semibold">
					{{ formatMessage(messages.byAuthor, { author: instance.author }) }}
				</span>
			</div>
		</div>
	</div>
</template>
