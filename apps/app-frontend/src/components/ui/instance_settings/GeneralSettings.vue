<script setup lang="ts">
import { pathToUrl } from '@/helpers/utils'
import { SpinnerIcon, TrashIcon, UploadIcon, PlusIcon, EditIcon, CopyIcon } from '@icmods/assets'
import { Avatar, ButtonStyled, OverflowMenu, Checkbox } from '@icmods/ui'
import { computed, ref, type Ref, watch } from 'vue'
import { duplicate, edit, edit_icon, get, list, remove } from '@/helpers/profile'
import { handleError } from '@/store/notifications'
import { trackEvent } from '@/helpers/analytics'
import { selectFile } from '@/helpers/intents'
import { defineMessages, useVIntl } from '@vintl/vintl'
import { useRouter } from 'vue-router'
import ConfirmModalWrapper from '@/components/ui/modal/ConfirmModalWrapper.vue'
import type { InstanceSettingsTabProps, GameInstance } from '../../../helpers/types'

const { formatMessage } = useVIntl()
const router = useRouter()

const deleteConfirmModal = ref()

const props = defineProps<InstanceSettingsTabProps>()

const title = ref(props.instance.name)
const icon: Ref<string | undefined> = ref(props.instance.icon_path)
const iconCacheBust = ref(0)
const resolvedIconUrl = computed(() => {
  if (!icon.value) return undefined
  const url = pathToUrl(icon.value)
  if (!url || url.startsWith('data:') || !iconCacheBust.value) return url
  return `${url}?t=${iconCacheBust.value}`
})
const groups = ref(props.instance.groups)

const newCategoryInput = ref('')

const installing = computed(() => props.instance.install_stage !== 'installed')

async function duplicateProfile() {
  await duplicate(props.instance.path).catch(handleError)
  trackEvent('InstanceDuplicate', {
    loader: props.instance.loader,
    game_version: props.instance.game_version,
  })
}

const allInstances = ref((await list()) as GameInstance[])
const availableGroups = computed(() => [
  ...new Set([...allInstances.value.flatMap((instance) => instance.groups), ...groups.value]),
])

async function resetIcon() {
  icon.value = undefined
  iconCacheBust.value = 0
  await edit_icon(props.instance.path, null).catch(handleError)
  trackEvent('InstanceRemoveIcon')
}

async function setIcon() {
  const value = await selectFile(false, ['png', 'jpeg', 'svg', 'webp', 'gif', 'jpg'])
  if (!value) return

  const picked = typeof value === 'object' ? value.path ?? value : value
  icon.value = picked
  await edit_icon(props.instance.path, picked).catch(handleError)
  const updated = await get(props.instance.path).catch(() => null)
  if (updated?.icon_path) {
    icon.value = updated.icon_path
  }
  iconCacheBust.value = Date.now()
  // icon edited above

  trackEvent('InstanceSetIcon')
}

const editProfileObject = computed(() => ({
  name: title.value.trim().substring(0, 32) ?? 'Modpack',
  groups: groups.value.map((x) => x.trim().substring(0, 32)).filter((x) => x.length > 0),
}))

const toggleGroup = (group: string) => {
  if (groups.value.includes(group)) {
    groups.value = groups.value.filter((x) => x !== group)
  } else {
    groups.value.push(group)
  }
}

const addCategory = () => {
  const text = newCategoryInput.value.trim()

  if (text.length > 0) {
    groups.value.push(text.substring(0, 32))
    newCategoryInput.value = ''
  }
}

watch(
  [title, groups, groups],
  async () => {
    await edit(props.instance.path, editProfileObject.value)
  },
  { deep: true },
)

const removing = ref(false)
async function removeProfile() {
  removing.value = true
  await remove(props.instance.path).catch(handleError)
  removing.value = false

  trackEvent('InstanceRemove', {
    loader: props.instance.loader,
    game_version: props.instance.game_version,
  })

  await router.push({ path: '/' })
}

const messages = defineMessages({
  name: {
    id: 'instance.settings.tabs.general.name',
    defaultMessage: 'Name',
  },
  libraryGroups: {
    id: 'instance.settings.tabs.general.library-groups',
    defaultMessage: 'Library groups',
  },
  libraryGroupsDescription: {
    id: 'instance.settings.tabs.general.library-groups.description',
    defaultMessage:
      'Library groups allow you to organize your modpacks into different sections in your library.',
  },
  libraryGroupsEnterName: {
    id: 'instance.settings.tabs.general.library-groups.enter-name',
    defaultMessage: 'Enter group name',
  },
  libraryGroupsCreate: {
    id: 'instance.settings.tabs.general.library-groups.create',
    defaultMessage: 'Create new group',
  },
  editIcon: {
    id: 'instance.settings.tabs.general.edit-icon',
    defaultMessage: 'Edit icon',
  },
  selectIcon: {
    id: 'instance.settings.tabs.general.edit-icon.select',
    defaultMessage: 'Select icon',
  },
  replaceIcon: {
    id: 'instance.settings.tabs.general.edit-icon.replace',
    defaultMessage: 'Replace icon',
  },
  removeIcon: {
    id: 'instance.settings.tabs.general.edit-icon.remove',
    defaultMessage: 'Remove icon',
  },
  duplicateInstance: {
    id: 'instance.settings.tabs.general.duplicate-instance',
    defaultMessage: 'Duplicate modpack',
  },
  duplicateInstanceDescription: {
    id: 'instance.settings.tabs.general.duplicate-instance.description',
    defaultMessage: 'Creates a copy of this modpack, including worlds, configs, mods, etc.',
  },
  duplicateButtonTooltipInstalling: {
    id: 'instance.settings.tabs.general.duplicate-button.tooltip.installing',
    defaultMessage: 'Cannot duplicate while installing.',
  },
  duplicateButton: {
    id: 'instance.settings.tabs.general.duplicate-button',
    defaultMessage: 'Duplicate',
  },
  deleteInstance: {
    id: 'instance.settings.tabs.general.delete',
    defaultMessage: 'Delete modpack',
  },
  deleteInstanceDescription: {
    id: 'instance.settings.tabs.general.delete.description',
    defaultMessage:
      'Permanently deletes an modpack from your device, including your worlds, configs, and all installed content. Be careful, as once you delete a modpack there is no way to recover it.',
  },
  deleteInstanceButton: {
    id: 'instance.settings.tabs.general.delete.button',
    defaultMessage: 'Delete modpack',
  },
  deletingInstanceButton: {
    id: 'instance.settings.tabs.general.deleting.button',
    defaultMessage: 'Deleting...',
  },
  deleteConfirmTitle: {
    id: 'instance.settings.tabs.general.delete.confirm.title',
    defaultMessage: 'Are you sure you want to delete this modpack?',
  },
  deleteConfirmDescription: {
    id: 'instance.settings.tabs.general.delete.confirm.description',
    defaultMessage:
      'If you proceed, all data for your modpack will be permanently erased, including your worlds. You will not be able to recover it.',
  },
  deleteConfirmProceed: {
    id: 'instance.settings.tabs.general.delete.confirm.proceed',
    defaultMessage: 'Delete',
  },
})
</script>

<template>
  <ConfirmModalWrapper
    ref="deleteConfirmModal"
    :title="formatMessage(messages.deleteConfirmTitle)"
    :description="formatMessage(messages.deleteConfirmDescription)"
    :has-to-type="false"
    :proceed-label="formatMessage(messages.deleteConfirmProceed)"
    :show-ad-on-close="false"
    @proceed="removeProfile"
  />
  <div class="block">
    <div class="float-end ml-4 relative group">
      <OverflowMenu
        v-tooltip="formatMessage(messages.editIcon)"
        class="bg-transparent border-none appearance-none p-0 m-0 cursor-pointer group-active:scale-95 transition-transform"
        :options="[
          {
            id: 'select',
            action: () => setIcon(),
          },
          {
            id: 'remove',
            color: 'danger',
            action: () => resetIcon(),
            shown: !!icon,
          },
        ]"
      >
        <Avatar
          :src="resolvedIconUrl"
          size="108px"
          class="!border-4 group-hover:brightness-75"
          :tint-by="props.instance.path"
          no-shadow
        />
        <div class="absolute top-0 right-0 m-2">
          <div
            class="p-2 m-0 text-primary flex items-center justify-center aspect-square bg-button-bg rounded-lg border-button-border border-solid border-[1px] hovering-icon-shadow"
          >
            <EditIcon aria-hidden="true" class="h-4 w-4 text-primary" />
          </div>
        </div>
        <template #select>
          <UploadIcon />
          {{ icon ? formatMessage(messages.replaceIcon) : formatMessage(messages.selectIcon) }}
        </template>
        <template #remove> <TrashIcon /> {{ formatMessage(messages.removeIcon) }} </template>
      </OverflowMenu>
    </div>
    <label for="instance-name" class="m-0 mb-1 text-lg font-extrabold text-contrast block">
      {{ formatMessage(messages.name) }}
    </label>
    <div class="flex">
      <input
        id="instance-name"
        v-model="title"
        autocomplete="off"
        maxlength="80"
        class="flex-grow"
        type="text"
      />
    </div>
    <template v-if="instance.install_stage == 'installed'">
      <div>
        <h2
          id="duplicate-instance-label"
          class="m-0 mt-4 mb-1 text-lg font-extrabold text-contrast block"
        >
          {{ formatMessage(messages.duplicateInstance) }}
        </h2>
        <p class="m-0 mb-2">
          {{ formatMessage(messages.duplicateInstanceDescription) }}
        </p>
      </div>
      <ButtonStyled>
        <button
          v-tooltip="installing ? formatMessage(messages.duplicateButtonTooltipInstalling) : null"
          aria-labelledby="duplicate-instance-label"
          :disabled="installing"
          @click="duplicateProfile"
        >
          <CopyIcon /> {{ formatMessage(messages.duplicateButton) }}
        </button>
      </ButtonStyled>
    </template>
    <h2 class="m-0 mt-4 mb-1 text-lg font-extrabold text-contrast block">
      {{ formatMessage(messages.libraryGroups) }}
    </h2>
    <p class="m-0 mb-2">
      {{ formatMessage(messages.libraryGroupsDescription) }}
    </p>
    <div class="flex flex-col gap-1">
      <Checkbox
        v-for="group in availableGroups"
        :key="group"
        :model-value="groups.includes(group)"
        :label="group"
        @click="toggleGroup(group)"
      />
      <div class="flex gap-2 items-center">
        <input
          v-model="newCategoryInput"
          type="text"
          :placeholder="formatMessage(messages.libraryGroupsEnterName)"
          @submit="() => addCategory"
        />
        <ButtonStyled>
          <button class="w-fit" @click="() => addCategory()">
            <PlusIcon /> {{ formatMessage(messages.libraryGroupsCreate) }}
          </button>
        </ButtonStyled>
      </div>
    </div>
    <h2 id="delete-instance-label" class="m-0 mt-4 mb-1 text-lg font-extrabold text-contrast block">
      {{ formatMessage(messages.deleteInstance) }}
    </h2>
    <p class="m-0 mb-2">
      {{ formatMessage(messages.deleteInstanceDescription) }}
    </p>
    <ButtonStyled color="red">
      <button
        aria-labelledby="delete-instance-label"
        :disabled="removing"
        @click="deleteConfirmModal.show()"
      >
        <SpinnerIcon v-if="removing" class="animate-spin" />
        <TrashIcon v-else />
        {{
          removing
            ? formatMessage(messages.deletingInstanceButton)
            : formatMessage(messages.deleteInstanceButton)
        }}
      </button>
    </ButtonStyled>
  </div>
</template>
<style scoped lang="scss">
.hovering-icon-shadow {
  box-shadow: var(--shadow-inset-sm), var(--shadow-raised);
}
</style>
