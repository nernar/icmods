<script setup>
import { XIcon, PlusIcon } from '@icmods/assets'
import { Button, Checkbox } from '@icmods/ui'
import { PackageIcon, VersionIcon } from '@/assets/icons'
import { nextTick, ref } from 'vue'
import { export_profile_mrpack, get_pack_export_candidates } from '@/helpers/profile.js'
import { selectFolder } from '@/helpers/intents'
import { handleError, useNotifications } from '@/store/notifications.js'
import ModalWrapper from '@/components/ui/modal/ModalWrapper.vue'
import { useVIntl, defineMessages } from '@vintl/vintl'

const { formatMessage } = useVIntl()

const messages = defineMessages({
  header: {
    id: 'modal.export.header',
    defaultMessage: 'Export modpack',
  },
  modpackNameLabel: {
    id: 'modal.export.name.label',
    defaultMessage: 'Modpack Name',
  },
  modpackNamePlaceholder: {
    id: 'modal.export.name.placeholder',
    defaultMessage: 'Modpack name',
  },
  versionLabel: {
    id: 'modal.export.version.label',
    defaultMessage: 'Version number',
  },
  descriptionLabel: {
    id: 'modal.export.description.label',
    defaultMessage: 'Description',
  },
  descriptionPlaceholder: {
    id: 'modal.export.description.placeholder',
    defaultMessage: 'Enter modpack description...',
  },
  selectFilesLabel: {
    id: 'modal.export.select-files',
    defaultMessage: 'Select files and folders to include in pack',
  },
  cancel: {
    id: 'modal.export.cancel',
    defaultMessage: 'Cancel',
  },
  export: {
    id: 'modal.export.submit',
    defaultMessage: 'Export',
  },
  exportedTitle: {
    id: 'modal.export.success.title',
    defaultMessage: 'Modpack exported',
  },
  exportedText: {
    id: 'modal.export.success.text',
    defaultMessage: '{name} has been exported successfully.',
  },
})

const props = defineProps({
  instance: {
    type: Object,
    required: true,
  },
})

defineExpose({
  show: () => {
    exportModal.value.show()
    nextTick(resizeDescription)
    initFiles()
  },
})

const exportModal = ref(null)
const descriptionInput = ref(null)
const nameInput = ref(props.instance.name)
const exportDescription = ref('')
const versionInput = ref('1.0.0')

const sanitizeDescription = (value) => String(value ?? '').replace(/[\r\n]+/g, ' ')

const resizeDescription = () => {
  const el = descriptionInput.value
  if (!el) return
  el.style.height = 'auto'
  const computed = window.getComputedStyle(el)
  const lineHeight = parseFloat(computed.lineHeight) || 24
  const paddingY = (parseFloat(computed.paddingTop) || 0) + (parseFloat(computed.paddingBottom) || 0)
  const maxHeight = lineHeight * 3 + paddingY
  el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`
  el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden'
}

const handleDescriptionInput = () => {
  const sanitized = sanitizeDescription(exportDescription.value)
  if (sanitized !== exportDescription.value) {
    exportDescription.value = sanitized
  }
  nextTick(resizeDescription)
}
const files = ref([])
const folders = ref([])
const showingFiles = ref(false)

const initFiles = async () => {
  const newFolders = new Map()
  const sep = '/'
  files.value = []
  try {
    const filePaths = await get_pack_export_candidates(props.instance.path)
    ;(Array.isArray(filePaths) ? filePaths : [])
      .map((folder) => ({
        path: folder,
        name: folder.split(sep).pop(),
        selected:
          folder.startsWith('mods') ||
          folder.startsWith('datapacks') ||
          folder.startsWith('resourcepacks') ||
          folder.startsWith('shaderpacks') ||
          folder.startsWith('config'),
        disabled:
          folder === 'profile.json' ||
          folder.startsWith('modrinth_logs') ||
          folder.startsWith('.fabric'),
      }))
      .filter((pathData) => !pathData.path.includes('.DS_Store'))
      .forEach((pathData) => {
        const parent = pathData.path.split(sep).slice(0, -1).join(sep)
        if (parent !== '') {
          if (newFolders.has(parent)) {
            newFolders.get(parent).push(pathData)
          } else {
            newFolders.set(parent, [pathData])
          }
        } else {
          files.value.push(pathData)
        }
      })
    folders.value = [...newFolders.entries()].map(([name, value]) => [
      {
        name,
        showingMore: false,
      },
      value,
    ])
  } catch (err) {
    folders.value = []
    handleError(err)
  }
}

const exportPack = async () => {
  const filesToExport = files.value.filter((file) => file.selected).map((file) => file.path)
  folders.value.forEach((args) => {
    args[1].forEach((child) => {
      if (child.selected) {
        filesToExport.push(child.path)
      }
    })
  })

  const outputPath = await selectFolder()
  if (outputPath) {
    exportModal.value.hide()
    await export_profile_mrpack(
      props.instance.path,
      outputPath + `/${nameInput.value} ${versionInput.value}.mrpack`,
      filesToExport,
      versionInput.value,
      sanitizeDescription(exportDescription.value).trim(),
      nameInput.value,
    )
      .then(() => {
        useNotifications().addNotification({
          title: formatMessage(messages.exportedTitle),
          text: formatMessage(messages.exportedText, { name: nameInput.value }),
          type: 'success',
        })
      })
      .catch((err) => handleError(err))
  }
}
</script>

<template>
  <ModalWrapper ref="exportModal" :header="formatMessage(messages.header)">
    <div class="modal-body">
      <div class="labeled_input">
        <p>{{ formatMessage(messages.modpackNameLabel) }}</p>
        <div class="iconified-input">
          <PackageIcon />
          <input
            v-model="nameInput"
            type="text"
            :placeholder="formatMessage(messages.modpackNamePlaceholder)"
            class="input"
          />
          <Button class="r-btn" @click="nameInput = ''">
            <XIcon />
          </Button>
        </div>
      </div>
      <div class="labeled_input">
        <p>{{ formatMessage(messages.versionLabel) }}</p>
        <div class="iconified-input">
          <VersionIcon />
          <input v-model="versionInput" type="text" placeholder="1.0.0" class="input" />
          <Button class="r-btn" @click="versionInput = ''">
            <XIcon />
          </Button>
        </div>
      </div>
      <div class="adjacent-input">
        <div class="labeled_input">
          <p>{{ formatMessage(messages.descriptionLabel) }}</p>

          <div class="textarea-wrapper description-textarea-wrapper">
            <textarea
              ref="descriptionInput"
              v-model="exportDescription"
              rows="1"
              :placeholder="formatMessage(messages.descriptionPlaceholder)"
              @keydown.enter.prevent
              @input="handleDescriptionInput"
            />
          </div>
        </div>
      </div>

      <div class="table">
        <div class="table-head">
          <div class="table-cell row-wise">
            {{ formatMessage(messages.selectFilesLabel) }}
            <Button
              class="sleek-primary collapsed-button"
              icon-only
              @click="() => (showingFiles = !showingFiles)"
            >
              <PlusIcon v-if="!showingFiles" />
              <XIcon v-else />
            </Button>
          </div>
        </div>
        <div v-if="showingFiles" class="table-content">
          <div v-for="[path, children] of folders" :key="path.name" class="table-row">
            <div class="table-cell file-entry">
              <div class="file-primary">
                <Checkbox
                  :model-value="children.every((child) => child.selected)"
                  :label="path.name"
                  class="select-checkbox"
                  :disabled="children.every((x) => x.disabled)"
                  @update:model-value="
                    (newValue) => children.forEach((child) => (child.selected = newValue))
                  "
                />
                <Checkbox
                  v-model="path.showingMore"
                  class="select-checkbox dropdown"
                  collapsing-toggle-style
                />
              </div>
              <div v-if="path.showingMore" class="file-secondary">
                <div v-for="child in children" :key="child.path" class="file-secondary-row">
                  <Checkbox
                    v-model="child.selected"
                    :label="child.name"
                    class="select-checkbox"
                    :disabled="child.disabled"
                  />
                </div>
              </div>
            </div>
          </div>
          <div v-for="file in files" :key="file.path" class="table-row">
            <div class="table-cell file-entry">
              <div class="file-primary">
                <Checkbox
                  v-model="file.selected"
                  :label="file.name"
                  :disabled="file.disabled"
                  class="select-checkbox"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="button-row push-right">
        <Button @click="exportModal.hide">
          <XIcon />
          {{ formatMessage(messages.cancel) }}
        </Button>
        <Button color="primary" @click="exportPack">
          <PackageIcon />
          {{ formatMessage(messages.export) }}
        </Button>
      </div>
    </div>
  </ModalWrapper>
</template>

<style scoped lang="scss">
.modal-body {
  display: flex;
  flex-direction: column;
  gap: var(--gap-md);
}

.labeled_input {
  display: flex;
  flex-direction: column;
  gap: var(--gap-sm);

  p {
    margin: 0;
  }
}

.select-checkbox {
  gap: var(--gap-sm);

  button.checkbox {
    border: none;
  }

  &.dropdown {
    margin-left: auto;
  }
}

.table-content {
  max-height: 18rem;
  overflow-y: auto;
}

.table {
  border: 1px solid var(--color-bg);
}

.file-entry {
  display: flex;
  flex-direction: column;
  gap: var(--gap-sm);
}

.file-primary {
  display: flex;
  align-items: center;
  gap: var(--gap-sm);
}

.file-secondary {
  margin-left: var(--gap-xl);
  display: flex;
  flex-direction: column;
  gap: var(--gap-sm);
  height: 100%;
  vertical-align: center;
}

.file-secondary-row {
  display: flex;
  align-items: center;
  gap: var(--gap-sm);
}

.button-row {
  display: flex;
  gap: var(--gap-sm);
  align-items: center;
}

.row-wise {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}

.description-textarea-wrapper {
  height: auto;

  textarea {
    flex: none;
    min-height: 2.5rem;
    max-height: 5.5rem;
    line-height: 1.5rem;
    border-radius: var(--radius-md);
    overflow-y: hidden;
  }
}
</style>
