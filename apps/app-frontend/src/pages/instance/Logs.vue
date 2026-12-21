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
    <div class="button-row">
      <input
        id="text-filter"
        v-model="searchFilter"
        autocomplete="off"
        type="text"
        class="text-filter"
        :placeholder="formatMessage(messages.filterPlaceholder)"
      />
      <div class="filter-group">
        <Checkbox
          v-for="level in levels"
          :key="level.toLowerCase()"
          v-model="levelFilters[level.toLowerCase()]"
          class="filter-checkbox"
        >
          {{ level }}
        </Checkbox>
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
        <div class="user no-wrap">
          <span :style="{ color: item.prefixColor, 'font-weight': item.weight }">{{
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
import { CheckIcon, ClipboardCopyIcon, ShareIcon, TrashIcon } from '@icmods/assets'
import { Button, Card, Checkbox, DropdownSelect } from '@icmods/ui'
import {
  delete_logs_by_filename,
  get_logs,
  get_output_by_filename,
  get_latest_log_cursor,
} from '@/helpers/logs.js'
import { computed, nextTick, onBeforeUnmount, onMounted, onUnmounted, ref, watch } from 'vue'
import { defineMessages, useVIntl } from '@vintl/vintl'
import dayjs from 'dayjs'
import isToday from 'dayjs/plugin/isToday'
import isYesterday from 'dayjs/plugin/isYesterday'
import { get_by_profile_path } from '@/helpers/process.js'
import { useRoute } from 'vue-router'
import { process_listener } from '@/helpers/events.js'
import { handleError } from '@/store/notifications.js'
import { ofetch } from 'ofetch'
import { RecycleScroller } from 'vue-virtual-scroller'
import 'vue-virtual-scroller/dist/vue-virtual-scroller.css'
import ShareModalWrapper from '@/components/ui/modal/ShareModalWrapper.vue'

dayjs.extend(isToday)
dayjs.extend(isYesterday)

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
})

const route = useRoute()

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

const currentLiveLog = ref(null)
const currentLiveLogCursor = ref(0)
const emptyText = ['No live game detected.', 'Start your game to proceed.']

const logs = ref([])


const logsColored = true

const selectedLogIndex = ref(0)
const copied = ref(false)
const logContainer = ref(null)
const interval = ref(null)
const userScrolled = ref(false)
const isAutoScrolling = ref(false)
const shareModal = ref(null)

const levels = ['Comment', 'Error', 'Warn', 'Info', 'Debug', 'Trace']
const levelFilters = ref({})
levels.forEach((level) => {
  levelFilters.value[level.toLowerCase()] = true
})
const searchFilter = ref('')

function shouldDisplay(processedLine) {
  if (!processedLine.level) {
    return true
  }

  if (!levelFilters.value[processedLine.level.toLowerCase()]) {
    return false
  }
  if (searchFilter.value !== '') {
    if (!processedLine.text.toLowerCase().includes(searchFilter.value.toLowerCase())) {
      return false
    }
  }
  return true
}

// Selects from the processed logs which ones should be displayed (shouldDisplay)
// In addition, splits each line by \n. Each split line is given the same properties as the original line
const displayProcessedLogs = computed(() => {
  return processedLogs.value.filter((l) => shouldDisplay(l))
})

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

function getLineMeta(text) {
  if (text.trimStart()[0] === '#') {
    return { level: 'Comment', weight: 'normal', prefixColor: 'var(--color-green)', textColor: 'var(--color-green)' }
  }
  if (text.includes('/ERROR') || text.includes('Exception:') || text.includes(':?]') || text.includes('Error') || text.includes('[thread') || text.includes('\tat')) {
    return { level: 'Error', weight: 'bold', prefixColor: 'var(--color-red)', textColor: 'var(--color-red)' }
  }
  if (text.includes('/WARN')) {
    return { level: 'Warn', weight: 'bold', prefixColor: 'var(--color-orange)', textColor: 'var(--color-orange)' }
  }
  if (text.includes('[System] [CHAT]')) {
    return { level: 'Info', weight: 'normal', prefixColor: 'var(--color-white)', textColor: 'var(--color-white)' }
  }
  if (text.includes('/INFO')) {
    return { level: 'Info', weight: 'normal', prefixColor: 'var(--color-blue)', textColor: undefined }
  }
  if (text.includes('/DEBUG')) {
    return { level: 'Debug', weight: 'normal', prefixColor: 'var(--color-blue)', textColor: undefined }
  }
  if (text.includes('/TRACE')) {
    return { level: 'Trace', weight: 'normal', prefixColor: 'var(--color-blue)', textColor: undefined }
  }
  return { level: undefined, weight: undefined, prefixColor: undefined, textColor: undefined }
}

const processedLogs = computed(() => {
  // split based on newline and timestamp lookahead
  // (not just newline because of multiline messages)
  const raw = logs.value[selectedLogIndex.value]?.stdout
  if (!raw) return []
  const splitPattern = /\n(?=(?:#|\[\d\d:\d\d:\d\d\]))/
  const lines = raw.split(splitPattern)
  const startIdx = Math.max(0, lines.length - MAX_DISPLAY_LINES)
  const processed = []
  let id = 0
  for (let i = startIdx; i < lines.length; i++) {
    const chunk = lines[i]
    const sepIdx = chunk.indexOf(']:')
    const prefix = sepIdx !== -1 ? chunk.slice(0, sepIdx + 2) : null
    const text = sepIdx !== -1 ? chunk.slice(sepIdx + 2) : chunk
    const { level, weight, prefixColor, textColor } = logsColored
      ? getLineMeta(chunk)
      : { level: getLineMeta(chunk).level, weight: 'normal', prefixColor: 'var(--color-white)', textColor: 'var(--color-white)' }
    const subLines = text.split('\n')
    for (let index = 0; index < subLines.length; index++) {
      processed.push({
        id: id++,
        text: subLines[index],
        prefix: index === 0 ? prefix : null,
        prefixColor,
        textColor,
        weight,
        level,
      })
    }
  }
  return processed.length > MAX_DISPLAY_LINES
    ? processed.slice(processed.length - MAX_DISPLAY_LINES)
    : processed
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
    log: { name: formatMessage(messages.liveLog), stdout: currentLiveLog.value || '', live: true },
  }
}

async function getLogs() {
  return ((await get_logs(props.instance?.path ?? '', true).catch(handleError)) ?? [])
    .filter(
      // filter out latest_stdout.log or anything without .log in it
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

    shareModal.value.show(url.url)
  }
}

watch(selectedLogIndex, async (newIndex) => {
  copied.value = false
  userScrolled.value = false

  if (logs.value.length > 1 && newIndex !== 0) {
    logs.value[newIndex].stdout = formatMessage(messages.loading)
    logs.value[newIndex].stdout =
      (await get_output_by_filename(
        props.instance?.path ?? '',
        logs.value[newIndex].log_type,
        logs.value[newIndex].filename,
      ).catch(handleError)) || ''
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
    logs.value[0] = { name: formatMessage(messages.liveLog), stdout: '', live: true }
  }
  // does not reset cursor
}

const isLineLevel = (text, level) => {
  if ((text.includes('/INFO') || text.includes('[System] [CHAT]')) && level === 'info') {
    return true
  }

  if (text.includes('/WARN') && level === 'warn') {
    return true
  }

  if (text.includes('/DEBUG') && level === 'debug') {
    return true
  }

  if (text.includes('/TRACE') && level === 'trace') {
    return true
  }

  const errorTriggers = ['/ERROR', 'Exception:', ':?]', 'Error', '[thread', '	at']
  if (level === 'error') {
    for (const trigger of errorTriggers) {
      if (text.includes(trigger)) return true
    }
  }

  if (text.trim()[0] === '#' && level === 'comment') {
    return true
  }
  return false
}

const getLineWeight = (text) => {
  if (
    !logsColored ||
    isLineLevel(text, 'info') ||
    isLineLevel(text, 'debug') ||
    isLineLevel(text, 'trace')
  ) {
    return 'normal'
  }

  if (isLineLevel(text, 'error') || isLineLevel(text, 'warn')) {
    return 'bold'
  }
}

const getLineLevel = (text) => {
  for (const level of levels) {
    if (isLineLevel(text, level.toLowerCase())) {
      return level
    }
  }
}

const getLineColor = (text, prefix) => {
  if (isLineLevel(text, 'comment')) {
    return 'var(--color-green)'
  }

  if (!logsColored || text.includes('[System] [CHAT]')) {
    return 'var(--color-white)'
  }
  if (
    (isLineLevel(text, 'info') || isLineLevel(text, 'debug') || isLineLevel(text, 'trace')) &&
    prefix
  ) {
    return 'var(--color-blue)'
  }
  if (isLineLevel(text, 'warn')) {
    return 'var(--color-orange)'
  }
  if (isLineLevel(text, 'error')) {
    return 'var(--color-red)'
  }
}

const getLinePrefix = (text) => {
  if (text.includes(']:')) {
    return text.split(']:')[0] + ']:'
  }
}

const getLineText = (text) => {
  if (text.includes(']:')) {
    if (text.split(']:').length > 2) {
      return text.split(']:').slice(1).join(']:')
    }
    return text.split(']:')[1]
  } else {
    return text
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

    // Allow resetting of userScrolled if the user scrolls to the bottom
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
    logs.value[0] = { name: formatMessage(messages.liveLog), stdout: '', live: true }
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
  font-family: var(--mono-font);
  background-color: var(--color-accent-contrast);
  color: var(--color-contrast);
  border-radius: var(--radius-lg);
  padding: 1.5rem;
  overflow-x: auto; /* Enables horizontal scrolling */
  overflow-y: hidden; /* Disables vertical scrolling on this wrapper */
  white-space: nowrap; /* Keeps content on a single line */
  white-space: normal;
  color-scheme: dark;
}

.filter-checkbox {
  margin-bottom: 0.3rem;
  font-size: 1rem;

  svg {
    display: flex;
    align-self: center;
    justify-self: center;
  }
}

.filter-group {
  display: flex;
  padding: 0.6rem;
  flex-direction: row;
  overflow: auto;
  gap: 0.5rem;

  &::-webkit-scrollbar-track,
  &::-webkit-scrollbar-thumb {
    border-radius: 10px;
  }
}

:deep(.vue-recycle-scroller__item-wrapper) {
  overflow: visible; /* Enables horizontal scrolling */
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

.user {
  height: 32%;
  padding: 0 12px;
  display: flex;

  align-items: center;
}
</style>
