<template>
  <div
    class="grid grid-cols-1 gap-x-8 gap-y-6 border-0 border-b border-solid border-divider pb-4 lg:grid-cols-[1fr_auto]"
  >
    <div class="flex items-center gap-4 min-w-0">
      <slot name="icon" />
      <div class="flex flex-col gap-1 min-w-0 overflow-hidden">
        <div class="truncate">
          <h1 class="inline m-0 text-2xl font-extrabold leading-none text-contrast">
            <slot name="title" />
          </h1>
          <span v-if="$slots['title-suffix']" class="ml-2"><slot name="title-suffix" /></span>
        </div>
        <p class="m-0 line-clamp-2 max-w-[40rem] empty:hidden">
          <slot name="summary" />
        </p>
        <div class="mt-auto flex flex-wrap gap-4 empty:hidden">
          <slot name="stats" />
        </div>
      </div>
    </div>
    <div class="flex flex-wrap gap-2 items-center">
      <slot name="actions" />
    </div>
  </div>
</template>
