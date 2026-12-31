<template>
  <div
    class="search-card card-shadow p-4 bg-bg-raised rounded-xl flex items-center gap-3 group cursor-pointer hover:brightness-90 transition-all"
    @click="
      () => {
        emit('open')
        $router.push({
          path: `/project/${project.project_id ?? project.id}`,
          query: { i: props.instance ? props.instance.path : undefined },
        })
      }
    "
  >
    <div class="search-card__icon icon w-[96px] h-[96px] relative shrink-0">
      <Avatar
        :src="project.icon_url"
        size="96px"
        class="search-icon origin-top transition-all"
        :class="{ 'grayscale opacity-65': outdated }"
      />
    </div>
    <div class="search-card__body flex flex-col gap-1.5 overflow-hidden">
      <div class="search-card__title gap-2 overflow-hidden no-wrap text-ellipsis">
        <span class="text-lg font-extrabold text-contrast m-0 leading-none">
          {{ project.title }}
        </span>
        <span v-if="project.author" class="ml-1.5 text-secondary">
          <IntlFormatted :message-id="messages.byAuthor" :values="{ author: project.author }">
            <template #author-link="{ children }">
              <router-link
                :to="`/user/${encodeURIComponent(project.author)}`"
                class="text-secondary hover:text-primary hover:underline"
                @click.stop
              >
                <component :is="() => children" />
              </router-link>
            </template>
          </IntlFormatted>
        </span>
        <span
          v-if="project.is_exclusive"
          class="ml-1.5 inline-flex items-center rounded px-1.5 py-0.5 text-xs font-bold align-middle"
          style="color: var(--color-orange); background: var(--color-orange-highlight)"
        >
          {{ formatMessage(messages.exclusive) }}
        </span>
      </div>
      <div class="search-card__description m-0 line-clamp-2">
        {{ project.description }}
      </div>
      <div
        v-if="(categories?.length ?? 0) > 0 || environment"
        class="search-card__tags flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"
      >
        <span
          v-if="environment"
          class="flex items-center gap-1 font-bold text-primary"
        >
          <component :is="environment.icon" aria-hidden="true" class="h-4 w-4 shrink-0" />
          <span>{{ environment.label }}</span>
        </span>
        <span
          v-for="tag in categories"
          :key="tag.name ?? tag"
          class="flex items-center gap-1 font-medium text-secondary"
        >
          <span
            v-if="tag.icon"
            aria-hidden="true"
            class="inline-flex items-center [&>svg]:h-4 [&>svg]:w-4 [&>svg]:shrink-0"
            v-html="tag.icon"
          />
          <TagsIcon v-else aria-hidden="true" class="h-4 w-4 shrink-0" />
          <span>{{ formatLocalizedCategory(formatMessage, tag.name ?? tag) }}</span>
        </span>
      </div>
    </div>
    <div class="search-card__stats flex flex-col gap-2 items-end shrink-0 ml-auto self-stretch">
      <div class="flex items-center gap-2">
        <DownloadIcon class="shrink-0" />
        <span>
          {{ formatNumber(project.downloads) }}
        </span>
      </div>
      <div class="flex items-center gap-2">
        <HeartIcon class="shrink-0" />
        <span>
          {{ formatNumber(project.follows ?? project.followers) }}
        </span>
      </div>
      <div class="search-card__action mt-auto relative">
        <div class="search-card__action-inner absolute bottom-0 right-0 w-fit">
          <ButtonStyled color="brand" type="outlined">
            <button
              :disabled="(installed && !modpack) || installing || blockedNative"
              :title="blockedNative ? formatMessage(messages.blockedNativeTitle) : undefined"
              class="shrink-0 no-wrap"
              @click.stop="install()"
            >
              <template v-if="!installed">
                <DownloadIcon v-if="modpack || instance" />
                <PlusIcon v-else />
              </template>
              <CheckIcon v-else />
              {{
                installing
                  ? formatMessage(messages.installing)
                  : blockedNative
                    ? formatMessage(messages.incompatible)
                    : installed
                      ? formatMessage(messages.installed)
                      : modpack || instance
                        ? formatMessage(messages.install)
                        : formatMessage(messages.add)
              }}
            </button>
          </ButtonStyled>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import {
  TagsIcon,
  DownloadIcon,
  HeartIcon,
  PlusIcon,
  CheckIcon,
  GlobeIcon,
  ClientIcon,
  MonitorSmartphoneIcon,
  ServerIcon,
} from '@icmods/assets'
import { ButtonStyled, Avatar, formatLocalizedCategory } from '@icmods/ui'
import { formatNumber } from '@icmods/utils'
import { ref, computed } from 'vue'
import { useVIntl, defineMessages } from '@vintl/vintl'
import { IntlFormatted } from '@vintl/vintl/components'
import { install as installVersion } from '@/store/install.js'

const { formatMessage } = useVIntl()

const messages = defineMessages({
  byAuthor: {
    id: 'search-card.by-author',
    defaultMessage: 'by <author-link>{author}</author-link>',
  },
  exclusive: {
    id: 'search-card.exclusive',
    defaultMessage: 'Exclusive',
  },
  blockedNativeTitle: {
    id: 'search-card.blocked-native',
    defaultMessage: 'Not compatible with your processor architecture',
  },
  installing: {
    id: 'search-card.installing',
    defaultMessage: 'Installing',
  },
  incompatible: {
    id: 'search-card.incompatible',
    defaultMessage: 'Incompatible',
  },
  installed: {
    id: 'search-card.installed',
    defaultMessage: 'Installed',
  },
  install: {
    id: 'search-card.install',
    defaultMessage: 'Install',
  },
  add: {
    id: 'search-card.add',
    defaultMessage: 'Add',
  },
  envClientOrServer: {
    id: 'search-card.env.client-or-server',
    defaultMessage: 'Client or server',
  },
  envClientAndServer: {
    id: 'search-card.env.client-and-server',
    defaultMessage: 'Client and server',
  },
  envClient: {
    id: 'search-card.env.client',
    defaultMessage: 'Client',
  },
  envServer: {
    id: 'search-card.env.server',
    defaultMessage: 'Server',
  },
  envUnsupported: {
    id: 'search-card.env.unsupported',
    defaultMessage: 'Unsupported',
  },
})

const props = defineProps({
  backgroundImage: {
    type: String,
    default: null,
  },
  project: {
    type: Object,
    required: true,
  },
  categories: {
    type: Array,
    required: true,
  },
  instance: {
    type: Object,
    default: null,
  },
  featured: {
    type: Boolean,
    default: false,
  },
  installed: {
    type: Boolean,
    default: false,
  },
  outdated: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['open', 'install'])

const installing = ref(false)

async function install() {
  installing.value = true
  try {
    await installVersion(
      props.project.project_id ?? props.project.id,
      null,
      props.instance ? props.instance.path : null,
      'SearchCard',
      (installedVersionId) => {
        installing.value = false
        if (installedVersionId) {
          emit('install', props.project.project_id ?? props.project.id)
        }
      },
    )
  } catch (err) {
    installing.value = false
    throw err
  }
}

const modpack = computed(() => props.project.project_type === 'modpack')
const blockedNative = computed(() => Boolean(props.project.outdated && props.project.has_native_libs))

const environment = computed(() => {
  const { project_type: type, client_side: client, server_side: server } = props.project
  if (type !== 'mod' && type !== 'modpack') return null
  if (client === 'optional' && server === 'optional') {
    return { label: formatMessage(messages.envClientOrServer), icon: MonitorSmartphoneIcon }
  }
  if (client === 'required' && server === 'required') {
    return { label: formatMessage(messages.envClientAndServer), icon: MonitorSmartphoneIcon }
  }
  if (
    (client === 'optional' || client === 'required') &&
    (server === 'optional' || server === 'unsupported')
  ) {
    return { label: formatMessage(messages.envClient), icon: ClientIcon }
  }
  if (
    (server === 'optional' || server === 'required') &&
    (client === 'optional' || client === 'unsupported')
  ) {
    return { label: formatMessage(messages.envServer), icon: ServerIcon }
  }
  if (client === 'unsupported' && server === 'unsupported') {
    return { label: formatMessage(messages.envUnsupported), icon: GlobeIcon }
  }
  return null
})
</script>

<style scoped lang="scss">
.display-mode--grid .search-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-rows: auto auto 1fr auto;
  align-items: start;
  gap: 0.75rem;
  height: 100%;

  .search-card__icon {
    grid-column: 1;
    grid-row: 1;
    width: 4.5rem;
    height: 4.5rem;

    :deep(.avatar) {
      width: 4.5rem !important;
      height: 4.5rem !important;
      min-width: 4.5rem !important;
      min-height: 4.5rem !important;
    }
  }

  .search-card__body {
    display: contents;
  }

  .search-card__title {
    grid-column: 2;
    grid-row: 1;
    align-self: center;
    white-space: normal;
  }

  .search-card__description {
    grid-column: 1 / -1;
    grid-row: 2;
  }

  .search-card__tags {
    grid-column: 1 / -1;
    grid-row: 3;
    align-self: start;
  }

  .search-card__stats {
    grid-column: 1 / -1;
    grid-row: 4;
    flex-direction: row;
    align-items: center;
    justify-content: flex-start;
    align-self: end;
    width: 100%;
    margin-left: 0;
    gap: 1rem;
  }

  .search-card__action {
    margin-top: 0;
    margin-left: auto;
  }

  .search-card__action-inner {
    position: static;
  }
}
</style>
