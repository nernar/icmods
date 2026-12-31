<template>
  <div :class="instance ? '' : 'p-6 h-full box-border'">
    <Card class="log-card" :class="{ 'standalone-log-card': !instance }">
      <div class="button-row">
        <DropdownSelect
          v-model="selectedLogIndex"
          :default-value="0"
          :name="formatMessage(messages.logDate)"
          :options="logs.map((_, index) => index)"
          :display-name="(option) => logs[option]?.name"
          :disabled="logs.length === 0"
        />
        <div class="button-group">
          <Button :disabled="!logs[selectedLogIndex]" @click="copyLog()">
            <ClipboardCopyIcon v-if="!copied" />
            <CheckIcon v-else />
            {{ copied ? formatMessage(messages.copied) : formatMessage(messages.copy) }}
          </Button>
          <Button color="primary" :disabled="offline || !logs[selectedLogIndex]" @click="share">
            <ShareIcon aria-hidden="true" />
            {{ formatMessage(messages.share) }}
          </Button>
          <Button
            v-if="logs[selectedLogIndex] && logs[selectedLogIndex].live === true"
            @click="clearLiveLog()"
          >
            <TrashIcon aria-hidden="true" />
            {{ formatMessage(messages.clear) }}
          </Button>
          <Button
            v-else
            :disabled="!logs[selectedLogIndex] || logs[selectedLogIndex].live === true"
            color="danger"
            @click="deleteLog()"
          >
            <TrashIcon aria-hidden="true" />
            {{ formatMessage(messages.delete) }}
          </Button>
        </div>
      </div>
      <div class="filter-row">
        <div class="iconified-input filter-search">
          <SearchIcon aria-hidden="true" />
          <input
            id="text-filter"
            v-model="searchFilter"
            autocomplete="off"
            type="text"
            class="text-filter"
            :placeholder="formatMessage(messages.filterPlaceholder)"
          />
          <Button v-if="searchFilter" class="r-btn" @click="searchFilter = ''">
            <XIcon aria-hidden="true" />
          </Button>
        </div>
        <div class="shrink-0">
          <ButtonStyled>
            <PopoutMenu dropdown-id="log-level-filters">
              <FilterIcon class="h-4 w-4 shrink-0" aria-hidden="true" />
              <span class="text-nowrap">{{ levelFilterLabel }}</span>
              <DropdownIcon class="h-5 w-5 text-secondary shrink-0" aria-hidden="true" />
              <template #menu>
                <div class="level-filter-grid" role="group" :aria-label="formatMessage(messages.filters)">
                  <button
                    v-for="level in levels"
                    :key="level.toLowerCase()"
                    v-tooltip="formatLevelLabel(level)"
                    type="button"
                    class="level-filter-btn"
                    :class="[
                      `level-filter-btn--${level.toLowerCase()}`,
                      { 'is-active': isLevelActive(level) },
                    ]"
                    :aria-label="formatLevelLabel(level)"
                    :aria-pressed="isLevelActive(level)"
                    @click="toggleLevel(level)"
                  >
                    <component :is="levelIconMap[level]" aria-hidden="true" />
                  </button>
                </div>
              </template>
            </PopoutMenu>
          </ButtonStyled>
        </div>
      </div>
      <div class="log-text">
        <RecycleScroller
          v-slot="{ item }"
          ref="logContainer"
          class="scroller"
          :items="displayProcessedLogs"
          direction="vertical"
          :item-size="20"
          key-field="id"
        >
          <div class="log-row no-wrap">
            <span v-if="item.prefix" :style="{ color: item.prefixColor, 'font-weight': item.weight }">{{
              item.prefix
            }}</span>
            <span :style="{ color: item.textColor }">{{ item.text }}</span>
          </div>
        </RecycleScroller>
      </div>
      <ShareModalWrapper
        ref="shareModal"
        :header="formatMessage(messages.shareHeader)"
        :share-title="formatMessage(messages.shareTitle)"
        :share-text="formatMessage(messages.shareText)"
        :open-in-new-tab="false"
        link
      />
    </Card>
  </div>
</template>

<script setup>
defineOptions({ inheritAttrs: false })
import {
  AlignLeftIcon,
  BanIcon,
  CheckIcon,
  ClipboardCopyIcon,
  CodeIcon,
  DropdownIcon,
  FilterIcon,
  InfoIcon,
  IssuesIcon,
  SearchIcon,
  ShareIcon,
  TrashIcon,
  XCircleIcon,
  XIcon,
} from '@icmods/assets'
import { Button, ButtonStyled, Card, DropdownSelect, PopoutMenu } from '@icmods/ui'
import {
  delete_logs_by_filename,
  get_logs,
  get_output_by_filename,
  get_latest_log_cursor,
} from '@/helpers/logs.js'
import {
  HORIZON_LOG_LEVELS,
  detectHorizonLogKind,
  parseHorizonLogs,
} from '@/helpers/horizonLogs.js'
import { computed, markRaw, nextTick, onBeforeUnmount, onMounted, onUnmounted, ref, watch } from 'vue'
import { defineMessages, useVIntl } from '@vintl/vintl'
import { process_listener } from '@/helpers/events.js'
import { handleError } from '@/store/notifications.js'
import { ofetch } from 'ofetch'
import { RecycleScroller } from 'vue-virtual-scroller'
import 'vue-virtual-scroller/dist/vue-virtual-scroller.css'
import ShareModalWrapper from '@/components/ui/modal/ShareModalWrapper.vue'

const { formatMessage } = useVIntl()
const messages = defineMessages({
  logDate: {
    id: 'instance.logs.date',
    defaultMessage: 'Log date',
  },
  copied: {
    id: 'common.copied',
    defaultMessage: 'Copied',
  },
  copy: {
    id: 'common.copy',
    defaultMessage: 'Copy',
  },
  share: {
    id: 'common.share',
    defaultMessage: 'Share',
  },
  clear: {
    id: 'instance.logs.action.clear',
    defaultMessage: 'Clear',
  },
  delete: {
    id: 'instance.logs.action.delete',
    defaultMessage: 'Delete',
  },
  filterPlaceholder: {
    id: 'instance.logs.filter.placeholder',
    defaultMessage: 'Type to filter logs...',
  },
  filters: {
    id: 'app.sidebar.filters',
    defaultMessage: 'Filters',
  },
  shareHeader: {
    id: 'instance.logs.share.header',
    defaultMessage: 'Share Log',
  },
  shareTitle: {
    id: 'instance.logs.share.title',
    defaultMessage: 'Modpack Log',
  },
  shareText: {
    id: 'instance.logs.share.text',
    defaultMessage: 'Check out this log from a modpack on Inner Core',
  },
  liveLog: {
    id: 'instance.logs.live-log',
    defaultMessage: 'Live Log',
  },
  unknown: {
    id: 'common.unknown',
    defaultMessage: 'Unknown',
  },
  loading: {
    id: 'common.loading',
    defaultMessage: 'Loading...',
  },
  levelFatal: {
    id: 'instance.logs.level.fatal',
    defaultMessage: 'Fatal',
  },
  levelError: {
    id: 'instance.logs.level.error',
    defaultMessage: 'Error',
  },
  levelWarn: {
    id: 'instance.logs.level.warn',
    defaultMessage: 'Warn',
  },
  levelInfo: {
    id: 'instance.logs.level.info',
    defaultMessage: 'Info',
  },
  levelDebug: {
    id: 'instance.logs.level.debug',
    defaultMessage: 'Debug',
  },
  levelVerbose: {
    id: 'instance.logs.level.verbose',
    defaultMessage: 'Verbose',
  },
})

const levelIconMap = {
  Fatal: markRaw(BanIcon),
  Error: markRaw(XCircleIcon),
  Warn: markRaw(IssuesIcon),
  Info: markRaw(InfoIcon),
  Debug: markRaw(CodeIcon),
  Verbose: markRaw(AlignLeftIcon),
}

const levelMessageMap = {
  Fatal: messages.levelFatal,
  Error: messages.levelError,
  Warn: messages.levelWarn,
  Info: messages.levelInfo,
  Debug: messages.levelDebug,
  Verbose: messages.levelVerbose,
}

function formatLevelLabel(level) {
  const descriptor = levelMessageMap[level]
  return descriptor ? formatMessage(descriptor) : level
}

const props = defineProps({
  instance: {
    type: Object,
    default: null,
  },
  offline: {
    type: Boolean,
    default: false,
  },
  playing: {
    type: Boolean,
    default: false,
  },
})

const currentLiveLog = ref('')
const currentLiveLogCursor = ref(0)

const logs = ref([])
const logsColored = true

const selectedLogIndex = ref(0)
const copied = ref(false)
let copyTimer = null
const logContainer = ref(null)
const interval = ref(null)
const userScrolled = ref(false)
const isAutoScrolling = ref(false)
const shareModal = ref(null)

const levels = HORIZON_LOG_LEVELS
const selectedLevels = ref([...levels])
const selectedLevelsSet = computed(
  () => new Set(selectedLevels.value.map((level) => level.toLowerCase())),
)
function isLevelActive(level) {
  return selectedLevelsSet.value.has(level.toLowerCase())
}

function toggleLevel(level) {
  if (selectedLevels.value.includes(level)) {
    selectedLevels.value = selectedLevels.value.filter((item) => item !== level)
  } else {
    selectedLevels.value = [...selectedLevels.value, level]
  }
}

const levelFilterLabel = computed(() =>
  selectedLevels.value.length === levels.length
    ? formatMessage(messages.filters)
    : `${formatMessage(messages.filters)} (${selectedLevels.value.length}/${levels.length})`,
)
const searchFilter = ref('')

const MAX_LOG_CHARS = 250000
const MAX_DISPLAY_LINES = 5000

function clampLogTail(text) {
  if (!text || text.length <= MAX_LOG_CHARS) return text || ''
  const start = text.length - MAX_LOG_CHARS
  const nextNewline = text.indexOf('\n', start)
  return nextNewline !== -1 && nextNewline < text.length - 1
    ? text.slice(nextNewline + 1)
    : text.slice(start)
}

const processedLogs = computed(() => {
  const activeLog = logs.value[selectedLogIndex.value]
  const raw = activeLog?.stdout
  if (!raw) return []
  const kind = activeLog.live ? 'horizon' : detectHorizonLogKind(activeLog.filename)
  return parseHorizonLogs(raw, {
    kind,
    maxLines: MAX_DISPLAY_LINES,
    colored: logsColored,
  })
})

const displayProcessedLogs = computed(() => {
  const needle = searchFilter.value.trim().toLowerCase()
  return processedLogs.value.filter((entry) => {
    if (entry.level && entry.level !== 'Meta' && !selectedLevelsSet.value.has(entry.level.toLowerCase())) {
      return false
    }
    if (needle !== '') {
      const hayPrefix = entry.prefix ? entry.prefix.toLowerCase() : ''
      const hayText = entry.text ? entry.text.toLowerCase() : ''
      if (!hayPrefix.includes(needle) && !hayText.includes(needle)) {
        return false
      }
    }
    return true
  })
})

async function getLiveStdLog() {
  const logCursor = await get_latest_log_cursor(
    props.instance?.path ?? '',
    currentLiveLogCursor.value,
  ).catch(handleError)
  let changed = false
  if (logCursor && logCursor.new_file) {
    currentLiveLog.value = ''
    changed = true
  }
  if (logCursor) {
    const chunk = logCursor.output || ''
    if (chunk.length > 0) {
      currentLiveLog.value = clampLogTail((currentLiveLog.value || '') + chunk)
      changed = true
    }
    currentLiveLogCursor.value = logCursor.cursor
  }
  return {
    changed,
    log: {
      name: formatMessage(messages.liveLog),
      filename: 'log.txt',
      stdout: currentLiveLog.value || '',
      live: true,
    },
  }
}

async function getLogs() {
  return ((await get_logs(props.instance?.path ?? '', true).catch(handleError)) ?? [])
    .filter(
      (log) =>
        log &&
        log.filename &&
        log.filename !== 'latest_stdout.log' &&
        log.filename !== 'latest_stdout' &&
        (log.filename.includes('.log') || log.filename.includes('.txt')),
    )
    .map((log) => {
      log.name = log.filename || formatMessage(messages.unknown)
      log.stdout = formatMessage(messages.loading)
      return log
    })
}

async function setLogs() {
  const [liveResult, allLogs] = await Promise.all([getLiveStdLog(), getLogs()])
  logs.value = [liveResult.log, ...allLogs]
}

const copyLog = () => {
  if (logs.value.length > 0 && logs.value[selectedLogIndex.value]) {
    navigator.clipboard.writeText(logs.value[selectedLogIndex.value].stdout)
    copied.value = true
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = false
    }, 2000)
  }
}

const share = async () => {
  if (logs.value.length > 0 && logs.value[selectedLogIndex.value]) {
    const url = await ofetch('https://api.mclo.gs/1/log', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: `content=${encodeURIComponent(logs.value[selectedLogIndex.value].stdout)}`,
    }).catch(handleError)

    if (url?.url) {
      shareModal.value?.show(url.url)
    }
  }
}

watch(selectedLogIndex, async (newIndex) => {
  copied.value = false
  userScrolled.value = false

  if (logs.value.length > 1 && newIndex !== 0 && logs.value[newIndex]) {
    const targetLog = logs.value[newIndex]
    targetLog.stdout = formatMessage(messages.loading)
    const contents =
      (await get_output_by_filename(
        props.instance?.path ?? '',
        targetLog.log_type,
        targetLog.filename,
      ).catch(handleError)) || ''
    if (logs.value[newIndex]?.filename === targetLog.filename) {
      logs.value[newIndex].stdout = clampLogTail(contents)
    }
  }
})

selectedLogIndex.value = 0

const deleteLog = async () => {
  if (logs.value[selectedLogIndex.value] && selectedLogIndex.value !== 0) {
    const deleteIndex = selectedLogIndex.value
    selectedLogIndex.value = deleteIndex - 1
    await delete_logs_by_filename(
      props.instance?.path ?? '',
      logs.value[deleteIndex].log_type,
      logs.value[deleteIndex].filename,
    ).catch(handleError)
    await setLogs()
  }
}

const clearLiveLog = async () => {
  currentLiveLog.value = ''
  if (logs.value.length > 0 && logs.value[0]?.live) {
    logs.value[0] = {
      name: formatMessage(messages.liveLog),
      filename: 'log.txt',
      stdout: '',
      live: true,
    }
  }
}

function handleUserScroll() {
  if (!isAutoScrolling.value) {
    userScrolled.value = true
  }
}

let pollingLiveLog = false
interval.value = setInterval(async () => {
  if (pollingLiveLog || logs.value.length === 0 || selectedLogIndex.value !== 0) return
  pollingLiveLog = true
  try {
    const { changed, log } = await getLiveStdLog()
    if (!changed) return
    logs.value[0] = log
    const scroll = logContainer.value?.getScroll()
    if (!scroll || !logContainer.value) return

    if (scroll.end >= logContainer.value.$el.scrollHeight - 10) userScrolled.value = false
    if (!userScrolled.value) {
      await nextTick()
      isAutoScrolling.value = true
      logContainer.value.scrollToItem(displayProcessedLogs.value.length - 1)
      setTimeout(() => (isAutoScrolling.value = false), 50)
    }
  } finally {
    pollingLiveLog = false
  }
}, 1000)

const unlistenProcesses = process_listener(async (e) => {
  if (e.event === 'launched') {
    currentLiveLog.value = ''
    if (logs.value.length > 0 && logs.value[0]?.live) {
      logs.value[0] = {
        name: formatMessage(messages.liveLog),
        filename: 'log.txt',
        stdout: '',
        live: true,
      }
    }
    currentLiveLogCursor.value = 0
    selectedLogIndex.value = 0
  }
  if (e.event === 'finished') {
    userScrolled.value = false
    await setLogs()
  }
})

onMounted(() => {
  setLogs().catch(handleError)
  logContainer.value?.$el?.addEventListener('scroll', handleUserScroll)
})

onBeforeUnmount(() => {
  logContainer.value?.$el?.removeEventListener('scroll', handleUserScroll)
})

onUnmounted(() => {
  clearInterval(interval.value)
  if (copyTimer) clearTimeout(copyTimer)
  Promise.resolve(unlistenProcesses).then((unlisten) => unlisten?.()).catch(() => {})
})
</script>

<style scoped lang="scss">
.log-card {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  height: calc(100vh - 11rem);
  &.standalone-log-card {
    height: 100%;
  }
}

.button-row {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.button-group {
  display: flex;
  flex-direction: row;
  gap: 0.5rem;
}

.log-text {
  width: 100%;
  height: 100%;
  min-height: 0;
  font-family: var(--mono-font);
  font-size: 0.85rem;
  background-color: var(--color-accent-contrast);
  color: var(--color-contrast);
  border-radius: var(--radius-lg);
  padding: 0.75rem 0;
  overflow-x: auto;
  overflow-y: hidden;
  color-scheme: dark;
}

.filter-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  flex-wrap: nowrap;
  gap: 0.5rem;
  width: 100%;
}

.filter-search {
  flex: 1 1 0%;
  min-width: 0;
}

.filter-search .text-filter {
  width: 100%;
  min-width: 0;
  padding-right: 2.25rem;
}

.level-filter-grid {
  display: grid;
  grid-template-columns: repeat(3, 2.5rem);
  gap: 0.375rem;
  padding: 0.25rem;
}

.level-filter-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background-color: transparent;
  color: var(--color-secondary);
  opacity: 0.45;
  cursor: pointer;
  transition:
    background-color 0.12s ease,
    color 0.12s ease,
    opacity 0.12s ease;

  svg {
    width: 1.25rem;
    height: 1.25rem;
  }

  &:hover {
    opacity: 0.8;
    background-color: var(--color-button-bg);
  }

  &.is-active {
    opacity: 1;
  }

  &--fatal.is-active {
    background-color: var(--color-red);
    color: var(--color-accent-contrast);
  }

  &--error.is-active {
    background-color: var(--color-red-highlight);
    color: var(--color-red);
  }

  &--warn.is-active {
    background-color: var(--color-orange-highlight);
    color: var(--color-orange);
  }

  &--info.is-active {
    background-color: var(--color-blue-highlight);
    color: var(--color-blue);
  }

  &--debug.is-active {
    background-color: var(--color-purple-highlight);
    color: var(--color-purple);
  }

  &--verbose.is-active {
    background-color: var(--color-button-bg);
    color: var(--color-contrast);
  }
}

:deep(.vue-recycle-scroller__item-wrapper) {
  overflow: visible;
}

:deep(.vue-recycle-scroller) {
  &::-webkit-scrollbar-corner {
    background-color: var(--color-bg);
    border-radius: 0 0 10px 0;
  }
}

.scroller {
  height: 100%;
}

.log-row {
  height: 20px;
  line-height: 20px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  white-space: pre;
}
</style>
