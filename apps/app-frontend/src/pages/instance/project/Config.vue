<script setup lang="ts">
import { ref, computed, onMounted, reactive } from 'vue'
import { defineMessages, useVIntl } from '@vintl/vintl'
import {
  get_config,
  get_config_info,
  get_config_proto,
  has_config_proto,
  reset_config,
  save_config,
} from '@/helpers/config'
import { Button, LoadingIndicator, Toggle, Slider } from '@icmods/ui'
import { ChevronLeftIcon, UndoIcon } from '@icmods/assets'
import { handleError } from '@/store/state'

const vintl = useVIntl()
const { formatMessage } = vintl
const messages = defineMessages({
  resetting: {
    id: 'instance.config.resetting',
    defaultMessage: 'Resetting...',
  },
  resetAll: {
    id: 'instance.config.reset-all',
    defaultMessage: 'Reset all',
  },
  resetToDefault: {
    id: 'instance.config.reset-to-default',
    defaultMessage: 'Reset to default',
  },
})

const props = defineProps({
  instance: {
    type: Object,
    required: true,
  },
  project: {
    type: Object,
    required: true,
  },
})

const loading = ref(true)
const resetting = ref(false)
const hasProtoFile = ref(false)
const config = ref<Record<string, any>>({})
const configProto = ref<Record<string, any>>({})
const configInfo = ref<Record<string, any>>({})
const expandedGroups = reactive<Record<string, boolean>>({})

const init = async () => {
  loading.value = true
  try {
    const [cfg, proto, info, protoExists] = await Promise.all([
      get_config(props.instance.path, props.project.path),
      get_config_proto(props.instance.path, props.project.path).catch(() => null),
      get_config_info(props.instance.path, props.project.path),
      has_config_proto(props.instance.path, props.project.path).catch(() => false),
    ])
    hasProtoFile.value = Boolean(protoExists)
    config.value = cfg || {}
    configProto.value = proto && Object.keys(proto).length > 0 ? proto : JSON.parse(JSON.stringify(config.value))
    configInfo.value = info || {}
  } catch (err) {
    handleError(err)
  }
  loading.value = false
}

onMounted(() => {
  init()
})

const infoProperties = computed(() => configInfo.value.properties || {})

function getInfoParam(paramPath: string, paramName: string) {
  const property = infoProperties.value[paramPath]
  if (!property) return null
  return property[paramName]
}

function getLocalizedInfoParam(paramPath: string, paramName: string) {
  const property = infoProperties.value[paramPath]
  if (!property) return null
  const value = property[paramName]
  if (!value) return null
  if (typeof value === 'string') return value

  const lang = String(vintl.locale || navigator.language || 'en').split('-')[0] || 'en'
  return value[lang] || value['en'] || null
}

function getReadableName(option: string) {
  const path = option.split('.')
  let name = path[path.length - 1]
  name = name.replace(/_/g, ' ')
  if (name.length > 1) {
    name = name.charAt(0).toUpperCase() + name.slice(1)
  }
  return name
}

function getNestedValue(obj: Record<string, any> | null | undefined, path: string) {
  if (!obj) return undefined
  const parts = path.split('.')
  if (parts.length === 1) return obj[parts[0]]
  return obj[parts[0]] ? obj[parts[0]][parts[1]] : undefined
}

function hasNestedKey(obj: Record<string, any> | null | undefined, path: string) {
  if (!obj) return false
  const parts = path.split('.')
  if (parts.length === 1) return Object.prototype.hasOwnProperty.call(obj, parts[0])
  const group = obj[parts[0]]
  return Boolean(
    group && typeof group === 'object' && Object.prototype.hasOwnProperty.call(group, parts[1]),
  )
}

function isSettingChanged(fullKey: string, currentValue: any) {
  if (hasProtoFile.value) {
    return hasNestedKey(config.value, fullKey)
  }
  if (!configProto.value || Object.keys(configProto.value).length === 0) return false
  const protoValue = getNestedValue(configProto.value, fullKey)
  if (protoValue === undefined) return false
  return JSON.stringify(currentValue) !== JSON.stringify(protoValue)
}

const schemaSource = computed(() =>
  Object.keys(configProto.value).length > 0 ? configProto.value : config.value,
)

const parsedSettings = computed(() => {
  const result: any[] = []
  const source = schemaSource.value || {}

  for (const [key, protoVal] of Object.entries(source)) {
    if (key.toLowerCase() === 'enabled') continue

    const displayStr = getInfoParam(key, 'display')
    if (displayStr === 'false' || displayStr === false) continue

    const condition = getInfoParam(key, 'displayIf')
    if (condition) {
      const isNegated = condition.startsWith('!')
      const target = isNegated ? condition.slice(1) : condition
      const val = getNestedValue(config.value, target) ?? getNestedValue(configProto.value, target)
      if (Boolean(val) === isNegated) continue
    }

    const index = getInfoParam(key, 'index') ?? 9999
    const currentGroupOrValue = config.value[key]

    if (typeof protoVal === 'object' && protoVal !== null && !Array.isArray(protoVal)) {
      const children: any[] = []
      const currentGroup =
        typeof currentGroupOrValue === 'object' && currentGroupOrValue !== null
          ? currentGroupOrValue
          : {}
      for (const [childKey, protoChildVal] of Object.entries(protoVal)) {
        if (childKey.toLowerCase() === 'enabled') continue

        const fullKey = `${key}.${childKey}`
        const currentValue = childKey in currentGroup ? currentGroup[childKey] : protoChildVal
        const changed = isSettingChanged(fullKey, currentValue)

        children.push({
          key: childKey,
          fullKey,
          value: currentValue,
          changed,
          name: getLocalizedInfoParam(fullKey, 'name') || getReadableName(fullKey),
          description: getLocalizedInfoParam(fullKey, 'description'),
          type: getInfoParam(fullKey, 'type'),
          min: parseInt(getInfoParam(fullKey, 'min') || '0'),
          max: parseInt(getInfoParam(fullKey, 'max') || '100'),
          index: getInfoParam(fullKey, 'index') ?? 9999,
        })
      }
      children.sort((a, b) => a.index - b.index)

      const collapsibleStr = getInfoParam(key, 'collapsible')
      const collapsible =
        collapsibleStr === null || collapsibleStr === undefined
          ? true
          : String(collapsibleStr) === 'true'
      const isExpanded = expandedGroups[key] ?? !collapsible

      result.push({
        isGroup: true,
        key,
        name: getLocalizedInfoParam(key, 'name') || getReadableName(key),
        description: getLocalizedInfoParam(key, 'description'),
        children,
        changed: children.some((child) => child.changed),
        index,
        collapsible,
        expanded: isExpanded,
      })
    } else {
      const currentValue = key in config.value ? currentGroupOrValue : protoVal
      result.push({
        isGroup: false,
        key,
        fullKey: key,
        value: currentValue,
        changed: isSettingChanged(key, currentValue),
        name: getLocalizedInfoParam(key, 'name') || getReadableName(key),
        description: getLocalizedInfoParam(key, 'description'),
        type: getInfoParam(key, 'type'),
        min: parseInt(getInfoParam(key, 'min') || '0'),
        max: parseInt(getInfoParam(key, 'max') || '100'),
        index,
      })
    }
  }

  result.sort((a, b) => a.index - b.index)
  return result
})

const hasChanges = computed(() => parsedSettings.value.some((setting) => setting.changed))

function updateValue(fullKey: string, newValue: any) {
  const parts = fullKey.split('.')
  if (parts.length === 1) {
    config.value[parts[0]] = newValue
  } else {
    if (!config.value[parts[0]] || typeof config.value[parts[0]] !== 'object') {
      config.value[parts[0]] = {}
    }
    config.value[parts[0]][parts[1]] = newValue
  }

  save_config(props.instance.path, props.project.path, config.value).catch(handleError)
}

function resetSetting(fullKey: string) {
  if (hasProtoFile.value) {
    const parts = fullKey.split('.')
    if (parts.length === 1) {
      delete config.value[parts[0]]
    } else if (config.value[parts[0]] && typeof config.value[parts[0]] === 'object') {
      delete config.value[parts[0]][parts[1]]
      if (Object.keys(config.value[parts[0]]).length === 0) {
        delete config.value[parts[0]]
      }
    }
    save_config(props.instance.path, props.project.path, config.value).catch(handleError)
    return
  }
  const defaultValue = getNestedValue(configProto.value, fullKey)
  if (defaultValue === undefined) return
  const cloned =
    typeof defaultValue === 'object' && defaultValue !== null
      ? JSON.parse(JSON.stringify(defaultValue))
      : defaultValue
  updateValue(fullKey, cloned)
}

async function resetAll() {
  resetting.value = true
  try {
    const freshConfig = await reset_config(props.instance.path, props.project.path)
    config.value =
      freshConfig ||
      (hasProtoFile.value
        ? { enabled: config.value?.enabled ?? true }
        : JSON.parse(JSON.stringify(configProto.value)))
  } catch (err) {
    handleError(err)
  } finally {
    resetting.value = false
  }
}

function handleInputNumber(e: Event, setting: any) {
  const el = e.target as HTMLInputElement
  const val = parseFloat(el.value)
  if (!isNaN(val)) {
    updateValue(setting.fullKey, val)
  }
}

function toggleGroup(group: any) {
  if (group.collapsible) {
    expandedGroups[group.key] = !group.expanded
  }
}
</script>

<template>
  <div class="flex flex-col gap-3 max-w-[48rem] w-full">
    <div v-if="!loading && hasChanges" class="flex justify-end">
      <Button :disabled="resetting" @click="resetAll">
        <UndoIcon class="w-4 h-4" />
        {{ resetting ? formatMessage(messages.resetting) : formatMessage(messages.resetAll) }}
      </Button>
    </div>

    <section v-if="loading" class="flex justify-center p-8">
      <LoadingIndicator />
    </section>

    <section v-else class="flex flex-col bg-bg-raised rounded-xl overflow-hidden">
      <div class="settings-list flex flex-col">
        <template v-for="setting in parsedSettings" :key="setting.key">
          <div v-if="setting.isGroup" class="setting-group">
            <div
              class="group-header flex items-center justify-between py-3 px-4 cursor-pointer select-none hover:bg-hover transition-colors"
              @click="toggleGroup(setting)"
            >
              <div class="flex flex-col">
                <span class="font-semibold text-lg text-contrast">{{ setting.name }}</span>
                <span v-if="setting.description" class="text-sm text-secondary">{{ setting.description }}</span>
              </div>
              <ChevronLeftIcon
                v-if="setting.collapsible"
                class="h-6 w-6 transition-transform"
                :class="setting.expanded ? 'rotate-90' : '-rotate-90'"
              />
            </div>

            <div v-show="setting.expanded" class="group-children flex flex-col pl-4">
              <template v-for="child in setting.children" :key="child.key">
                <div
                  class="setting-item flex flex-col justify-between gap-4 py-2 px-4 transition-colors"
                  :class="child.type === 'SeekBar' ? 'items-stretch' : 'sm:flex-row sm:items-center'"
                >
                  <div class="flex flex-col flex-1">
                    <span class="font-medium text-contrast">{{ child.name }}</span>
                    <span v-if="child.description" class="text-sm text-secondary whitespace-pre-wrap mt-1">{{ child.description }}</span>
                  </div>

                  <div
                    class="setting-editor flex items-center justify-end gap-2"
                    :class="child.type === 'SeekBar' ? 'w-full' : 'w-full sm:w-1/3'"
                  >
                    <Button
                      v-if="child.changed"
                      v-tooltip="formatMessage(messages.resetToDefault)"
                      icon-only
                      transparent
                      class="shrink-0"
                      :aria-label="formatMessage(messages.resetToDefault)"
                      @click="resetSetting(child.fullKey)"
                    >
                      <UndoIcon class="w-4 h-4 text-secondary hover:text-contrast" />
                    </Button>

                    <Toggle
                      v-if="typeof child.value === 'boolean'"
                      :id="`toggle-${child.fullKey}`"
                      :model-value="child.value"
                      :checked="child.value"
                      @update:model-value="(val) => updateValue(child.fullKey, val)"
                    />

                    <Slider
                      v-else-if="child.type === 'SeekBar'"
                      :min="child.min"
                      :max="child.max"
                      :step="1"
                      :model-value="child.value"
                      class="w-full"
                      @update:model-value="(val) => updateValue(child.fullKey, val)"
                    />

                    <input
                      v-else-if="typeof child.value === 'number'"
                      type="number"
                      class="text-input w-full"
                      :value="child.value"
                      @change="(e) => handleInputNumber(e, child)"
                      @blur="(e) => handleInputNumber(e, child)"
                    />

                    <input
                      v-else
                      type="text"
                      class="text-input w-full"
                      :value="child.value"
                      @change="(e) => updateValue(child.fullKey, (e.target as HTMLInputElement).value)"
                      @blur="(e) => updateValue(child.fullKey, (e.target as HTMLInputElement).value)"
                    />
                  </div>
                </div>
              </template>
            </div>
          </div>

          <div
            v-else
            class="setting-item flex flex-col justify-between gap-4 py-2 px-4 transition-colors"
            :class="setting.type === 'SeekBar' ? 'items-stretch' : 'sm:flex-row sm:items-center'"
          >
            <div class="flex flex-col flex-1">
              <span class="font-medium text-contrast">{{ setting.name }}</span>
              <span v-if="setting.description" class="text-sm text-secondary whitespace-pre-wrap mt-1">{{ setting.description }}</span>
            </div>

            <div
              class="setting-editor flex items-center justify-end gap-2"
              :class="setting.type === 'SeekBar' ? 'w-full' : 'w-full sm:w-1/3'"
            >
              <Button
                v-if="setting.changed"
                v-tooltip="formatMessage(messages.resetToDefault)"
                icon-only
                transparent
                class="shrink-0"
                :aria-label="formatMessage(messages.resetToDefault)"
                @click="resetSetting(setting.fullKey)"
              >
                <UndoIcon class="w-4 h-4 text-secondary hover:text-contrast" />
              </Button>

              <Toggle
                v-if="typeof setting.value === 'boolean'"
                :id="`toggle-${setting.fullKey}`"
                :model-value="setting.value"
                :checked="setting.value"
                @update:model-value="(val) => updateValue(setting.fullKey, val)"
              />

              <Slider
                v-else-if="setting.type === 'SeekBar'"
                :min="setting.min"
                :max="setting.max"
                :step="1"
                :model-value="setting.value"
                class="w-full"
                @update:model-value="(val) => updateValue(setting.fullKey, val)"
              />

              <input
                v-else-if="typeof setting.value === 'number'"
                type="number"
                class="text-input w-full"
                :value="setting.value"
                @change="(e) => handleInputNumber(e, setting)"
                @blur="(e) => handleInputNumber(e, setting)"
              />

              <input
                v-else
                type="text"
                class="text-input w-full"
                :value="setting.value"
                @change="(e) => updateValue(setting.fullKey, (e.target as HTMLInputElement).value)"
                @blur="(e) => updateValue(setting.fullKey, (e.target as HTMLInputElement).value)"
              />
            </div>
          </div>
        </template>
      </div>
    </section>
  </div>
</template>

<style scoped lang="scss">
.text-input {
  background: var(--color-bg);
  border: 1px solid var(--color-divider);
  color: var(--color-contrast);
  padding: 0.5rem 0.75rem;
  border-radius: 0.25rem;
  width: 100%;
  font-family: inherit;
  font-size: inherit;
  &:focus {
    outline: none;
    border-color: var(--color-brand);
  }
}
</style>
