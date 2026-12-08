<script setup lang="ts">
import { DropdownIcon, PlusIcon, FolderOpenIcon } from '@icmods/assets'
import { ButtonStyled, OverflowMenu } from '@icmods/ui'
import { add_project_from_path } from '@/helpers/profile.js'
import { selectFile } from '@/helpers/intents'
import { handleError } from '@/store/notifications.js'
import { useRouter } from 'vue-router'

const props = defineProps({
  instance: {
    type: Object,
    required: true,
  },
})

const router = useRouter()

const handleAddContentFromFile = async () => {
  const newProject = await selectFile(true)
  if (!newProject) return

  for (const project of newProject) {
    await add_project_from_path(props.instance.path, project.path ?? project).catch(handleError)
  }
}

const handleSearchContent = async () => {
  await router.push({
    path: `/browse/${props.instance.loader === 'vanilla' ? 'resourcepack' : 'mod'}`,
    query: { i: props.instance.path },
  })
}
</script>

<template>
  <div class="joined-buttons add-content-split">
    <ButtonStyled>
      <button class="install-main-btn" @click="handleSearchContent">
        <PlusIcon />
        Install
      </button>
    </ButtonStyled>
    <ButtonStyled>
      <OverflowMenu
        class="install-dropdown-btn"
        :options="[
          {
            id: 'from_file',
            action: handleAddContentFromFile,
          },
        ]"
      >
        <DropdownIcon />
        <template #from_file>
          <FolderOpenIcon />
          <span class="no-wrap"> Add from file </span>
        </template>
      </OverflowMenu>
    </ButtonStyled>
  </div>
</template>

<style scoped lang="scss">
.add-content-split :deep(.install-main-btn),
.add-content-split :deep(.install-dropdown-btn) {
  height: 40px !important;
}

.add-content-split :deep(.install-main-btn) {
  padding-inline: 1rem !important;
}
</style>
