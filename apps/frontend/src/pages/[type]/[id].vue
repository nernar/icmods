<template>
  <Teleport v-if="flags.projectBackground" to="#fixed-background-teleport">
    <ProjectBackgroundGradient :project="project" />
  </Teleport>
  <div v-if="route.name.startsWith('type-id-settings')" class="normal-page">
    <div class="normal-page__sidebar">
      <aside class="universal-card">
        <Breadcrumbs
          :current-title="formatMessage(extraMessages.settings)"
          :link-stack="[
            {
              href: organization
                ? `/organization/${organization.slug}/settings/projects`
                : `/dashboard/projects`,
              label: formatMessage(extraMessages.projects),
            },
            {
              href: `/${project.project_type}/${project.slug ? project.slug : project.id}`,
              label: project.title,
              allowTrimming: true,
            },
          ]"
        />
        <div class="settings-header">
          <Avatar
            :src="project.icon_url"
            :alt="project.title"
            size="sm"
            class="settings-header__icon"
          />
          <div class="settings-header__text">
            <h1 class="wrap-as-needed">
              {{ project.title }}
            </h1>
            <Badge :type="project.status" />
          </div>
        </div>
        <h2>{{ formatMessage(extraMessages.projectSettings) }}</h2>
        <NavStack>
          <NavStackItem
            :link="`/${project.project_type}/${project.slug ? project.slug : project.id}/settings`"
            :label="formatMessage(extraMessages.general)"
          >
            <SettingsIcon aria-hidden="true" />
          </NavStackItem>
          <NavStackItem
            :link="`/${project.project_type}/${
              project.slug ? project.slug : project.id
            }/settings/tags`"
            :label="formatMessage(extraMessages.tags)"
          >
            <TagsIcon aria-hidden="true" />
          </NavStackItem>
          <NavStackItem
            :link="`/${project.project_type}/${
              project.slug ? project.slug : project.id
            }/settings/localization`"
            :label="formatMessage(extraMessages.localization)"
            :dot="hasIncompleteLocalization"
          >
            <LanguagesIcon aria-hidden="true" />
          </NavStackItem>
          <NavStackItem
            :link="`/${project.project_type}/${
              project.slug ? project.slug : project.id
            }/settings/description`"
            :label="formatMessage(messages.descriptionTab)"
          >
            <DescriptionIcon aria-hidden="true" />
          </NavStackItem>
          <NavStackItem
            :link="`/${project.project_type}/${
              project.slug ? project.slug : project.id
            }/settings/links`"
            :label="formatMessage(extraMessages.links)"
          >
            <LinksIcon aria-hidden="true" />
          </NavStackItem>
          <NavStackItem
            :link="`/${project.project_type}/${
              project.slug ? project.slug : project.id
            }/settings/license`"
            :label="formatMessage(extraMessages.license)"
          >
            <CopyrightIcon aria-hidden="true" />
          </NavStackItem>
          <h3>{{ formatMessage(extraMessages.view) }}</h3>
          <NavStackItem
            :link="`/${project.project_type}/${
              project.slug ? project.slug : project.id
            }/settings/members`"
            :label="formatMessage(extraMessages.members)"
          >
            <UsersIcon aria-hidden="true" />
          </NavStackItem>
          <NavStackItem
            :link="`/${project.project_type}/${
              project.slug ? project.slug : project.id
            }/settings/analytics`"
            :label="formatMessage(extraMessages.analytics)"
          >
            <ChartIcon aria-hidden="true" />
          </NavStackItem>
        </NavStack>
      </aside>
    </div>
    <div class="normal-page__content">
      <ProjectMemberHeader
        v-if="currentMember"
        :project="project"
        :versions="versions"
        :current-member="currentMember"
        :is-settings="route.name.startsWith('type-id-settings')"
        :route-name="route.name"
        :set-processing="setProcessing"
        :collapsed="collapsedChecklist"
        :toggle-collapsed="() => (collapsedChecklist = !collapsedChecklist)"
        :all-members="allMembers"
        :update-members="updateMembers"
        :auth="auth"
        :tags="tags"
      />
      <NuxtPage
        :project="settingsProject"
        v-model:versions="versions"
        v-model:featured-versions="featuredVersions"
        v-model:members="members"
        v-model:all-members="allMembers"
        v-model:dependencies="dependencies"
        v-model:organization="organization"
        :current-member="currentMember"
        :patch-project="patchProject"
        :patch-icon="patchIcon"
        :reset-project="resetProject"
        :reset-organization="resetOrganization"
        :reset-members="resetMembers"
        :translations-data="translationsData"
        :refresh-translations="refreshTranslations"
        :route="route"
      />
    </div>
  </div>
  <div v-else class="experimental-styles-within">
    <NewModal ref="settingsModal">
      <template #title>
        <Avatar :src="project.icon_url" :alt="project.title" class="icon" size="32px" />
        <span class="text-lg font-extrabold text-contrast"> {{ formatMessage(extraMessages.settings) }} </span>
      </template>
    </NewModal>
    <NewModal ref="modalLicense" :header="project.license.name ? project.license.name : formatMessage(extraMessages.license)">
      <template #title>
        <Avatar :src="project.icon_url" :alt="project.title" class="icon" size="32px" no-shadow />
        <span class="text-lg font-extrabold text-contrast">
          {{ project.license.name ? project.license.name : formatMessage(extraMessages.license) }}
        </span>
      </template>
      <div
        class="markdown-body"
        v-html="
          renderString(licenseText).isEmpty ? formatMessage(extraMessages.loadingLicense) : renderString(licenseText)
        "
      />
    </NewModal>
    <div
      class="over-the-top-download-animation"
      :class="{ 'animation-hidden': !overTheTopDownloadAnimation }"
    >
      <div>
        <div
          class="animation-ring-3 flex items-center justify-center rounded-full border-4 border-solid border-brand bg-brand-highlight opacity-40"
        ></div>
        <div
          class="animation-ring-2 flex items-center justify-center rounded-full border-4 border-solid border-brand bg-brand-highlight opacity-60"
        ></div>
        <div
          class="animation-ring-1 flex items-center justify-center rounded-full border-4 border-solid border-brand bg-brand-highlight"
        >
          <DownloadIcon class="h-20 w-20 text-contrast" />
        </div>
      </div>
    </div>
    <NewModal
      ref="downloadModal"
      :on-show="
        () => {
          navigateTo({ query: route.query, hash: '#download' });
        }
      "
      :on-hide="
        () => {
          navigateTo({ query: route.query, hash: '' });
        }
      "
    >
      <template #title>
        <Avatar :src="project.icon_url" :alt="project.title" class="icon" size="32px" />
        <div class="truncate text-lg font-extrabold text-contrast">
          {{ formatMessage(extraMessages.downloadTitle, { title: project.title }) }}
        </div>
      </template>
      <template #default>
        <div class="mx-auto flex max-w-[40rem] flex-col gap-4 md:w-[30rem]">
          <div class="horizon-section contents">
            <div class="mx-auto flex w-fit flex-col">
              <ButtonStyled color="brand">
                <a
                  class="w-fit"
                  :href="`horizon://icmods/${project.slug}`"
                  @click="() => installWithApp()"
                >
                  <HorizonIcon aria-hidden="true" />
                  {{ formatMessage(extraMessages.installWithHorizon) }}
                  <ExternalIcon aria-hidden="true" />
                </a>
              </ButtonStyled>
              <Accordion ref="getHorizonAccordion">
                <a
                  class="mt-2 flex justify-center text-brand-blue hover:underline"
                  :target="$external()"
                  href="https://gitlab.com/zhekasmirnov/horizon-cloud-config/-/raw/master/horizon/app-x64-release.apk?inline=false"
                >
                  {{ formatMessage(extraMessages.dontHaveHorizon) }}
                </a>
              </Accordion>
            </div>

            <div class="flex items-center gap-4 px-4">
              <div class="flex h-[2px] w-full rounded-2xl bg-button-bg"></div>
              <span class="flex-shrink-0 text-sm font-semibold text-secondary"> {{ formatMessage(extraMessages.or) }} </span>
              <div class="flex h-[2px] w-full rounded-2xl bg-button-bg"></div>
            </div>
          </div>
          <div class="mx-auto flex w-fit flex-col gap-2">
            <ButtonStyled v-if="project.game_versions.length === 1">
              <div class="disabled button-like">
                <GameIcon aria-hidden="true" />
                {{
                  currentGameVersion
                    ? formatMessage(extraMessages.gameVersionSelected, { version: currentGameVersion })
                    : formatMessage(extraMessages.noGameVersions)
                }}
                <InfoIcon
                  v-tooltip="formatMessage(extraMessages.onlyForVersion, { title: project.title, version: currentGameVersion })"
                  class="ml-auto size-5"
                />
              </div>
            </ButtonStyled>
            <Accordion
              v-else
              ref="gameVersionAccordion"
              class="accordion-with-bg"
              @on-open="
                () => {
                  if (platformAccordion) {
                    platformAccordion.close();
                  }
                }
              "
            >
              <template #title>
                <GameIcon aria-hidden="true" />
                {{
                  currentGameVersion
                    ? formatMessage(extraMessages.gameVersionSelected, { version: currentGameVersion })
                    : formatMessage(extraMessages.selectGameVersion)
                }}
              </template>
              <ScrollablePanel :class="project.game_versions.length > 4 ? 'h-[15rem]' : ''">
                <ButtonStyled
                  v-for="gameVersion in project.game_versions.slice().reverse()"
                  :key="gameVersion"
                  :color="currentGameVersion === gameVersion ? 'brand' : 'standard'"
                >
                  <button
                    v-tooltip="
                      !possibleGameVersions.includes(gameVersion)
                        ? formatMessage(extraMessages.unsupportedVersionPlatform, {
                            title: project.title,
                            version: gameVersion,
                            platform: formatCategory(currentPlatform),
                          })
                        : null
                    "
                    :class="{
                      'looks-disabled !text-brand-red': !possibleGameVersions.includes(gameVersion),
                    }"
                    @click="
                      () => {
                        userSelectedGameVersion = gameVersion;
                        gameVersionAccordion.close();
                        if (!currentPlatform && platformAccordion) {
                          platformAccordion.open();
                        }

                        navigateTo({
                          query: {
                            ...route.query,
                            ...(userSelectedGameVersion && { version: userSelectedGameVersion }),
                            ...(userSelectedPlatform && { loader: userSelectedPlatform }),
                          },
                          hash: route.hash,
                        });
                      }
                    "
                  >
                    {{ gameVersion }}
                    <CheckIcon v-if="userSelectedGameVersion === gameVersion" />
                  </button>
                </ButtonStyled>
              </ScrollablePanel>
            </Accordion>
            <!-- TODO: Do we really need to support other loaders, like ModPE and such? -->
            <!-- ButtonStyled v-if="project.loaders.length === 1">
              <div class="disabled button-like">
                <WrenchIcon aria-hidden="true" />
                {{
                  currentPlatform
                    ? `Platform: ${formatCategory(currentPlatform)}`
                    : "Error: no platforms found"
                }}
                <InfoIcon
                  v-tooltip="
                    `${project.title} is only available for ${formatCategory(currentPlatform)}`
                  "
                  class="ml-auto size-5"
                />
              </div>
            </ButtonStyled -->
            <Accordion
              v-if="project.loaders.length > 1"
              ref="platformAccordion"
              class="accordion-with-bg"
              @on-open="
                () => {
                  if (gameVersionAccordion) {
                    gameVersionAccordion.close();
                  }
                }
              "
            >
              <template #title>
                <WrenchIcon aria-hidden="true" />
                {{
                  currentPlatform
                    ? formatMessage(extraMessages.platformSelected, { platform: formatCategory(currentPlatform) })
                    : formatMessage(extraMessages.selectPlatform)
                }}
              </template>
              <ScrollablePanel :class="project.loaders.length > 4 ? 'h-[15rem]' : ''">
                <ButtonStyled
                  v-for="platform in project.loaders.slice().reverse()"
                  :key="platform"
                  :color="currentPlatform === platform ? 'brand' : 'standard'"
                >
                  <button
                    v-tooltip="
                      !possiblePlatforms.includes(platform)
                        ? formatMessage(extraMessages.unsupportedPlatformVersion, {
                            title: project.title,
                            platform: formatCategory(platform),
                            version: currentGameVersion,
                          })
                        : null
                    "
                    :class="{
                      'looks-disabled !text-brand-red': !possiblePlatforms.includes(platform),
                    }"
                    @click="
                      () => {
                        userSelectedPlatform = platform;

                        platformAccordion.close();
                        if (!currentGameVersion && gameVersionAccordion) {
                          gameVersionAccordion.open();
                        }

                        navigateTo({
                          query: {
                            ...route.query,
                            ...(userSelectedGameVersion && { version: userSelectedGameVersion }),
                            ...(userSelectedPlatform && { loader: userSelectedPlatform }),
                          },
                          hash: route.hash,
                        });
                      }
                    "
                  >
                    {{ formatCategory(platform) }}
                    <CheckIcon v-if="userSelectedPlatform === platform" />
                  </button>
                </ButtonStyled>
              </ScrollablePanel>
            </Accordion>
          </div>

          <AutomaticAccordion div class="flex flex-col gap-2">
            <VersionSummary
              v-if="filteredRelease"
              :version="filteredRelease"
              @on-download="onDownload"
              @on-navigate="downloadModal.hide"
            />
            <VersionSummary
              v-if="filteredBeta"
              :version="filteredBeta"
              @on-download="onDownload"
              @on-navigate="downloadModal.hide"
            />
            <VersionSummary
              v-if="filteredAlpha"
              :version="filteredAlpha"
              @on-download="onDownload"
              @on-navigate="downloadModal.hide"
            />
            <p
              v-if="
                currentPlatform &&
                currentGameVersion &&
                !filteredRelease &&
                !filteredBeta &&
                !filteredAlpha
              "
            >
              {{
                formatMessage(extraMessages.noVersionsForFilter, {
                  version: currentGameVersion,
                  platform: formatCategory(currentPlatform),
                })
              }}
            </p>
          </AutomaticAccordion>
        </div>
      </template>
    </NewModal>
    <CollectionCreateModal ref="modal_collection" :project-ids="[project.id]" />
    <div
      class="new-page sidebar"
      :class="{
        'alt-layout': cosmetics.leftContentLayout,
      }"
    >
      <div class="normal-page__header relative my-4">
        <ProjectHeader :project="project" :member="!!currentMember">
          <template #actions>
            <div class="hidden sm:contents">
              <ButtonStyled
                size="large"
                :color="route.name === 'type-id-version-version' ? `standard` : `brand`"
              >
                <button @click="(event) => downloadModal.show(event)">
                  <DownloadIcon aria-hidden="true" />
                  {{ formatMessage(extraMessages.download) }}
                </button>
              </ButtonStyled>
            </div>
            <div class="contents sm:hidden">
              <ButtonStyled
                size="large"
                circular
                :color="route.name === 'type-id-version-version' ? `standard` : `brand`"
              >
                <button
                  :aria-label="formatMessage(extraMessages.download)"
                  class="flex sm:hidden"
                  @click="(event) => downloadModal.show(event)"
                >
                  <DownloadIcon aria-hidden="true" />
                </button>
              </ButtonStyled>
            </div>
            <ClientOnly>
              <ButtonStyled
                size="large"
                circular
                :color="following ? 'red' : 'standard'"
                color-fill="none"
                hover-color-fill="background"
              >
                <button
                  v-if="auth.user"
                  v-tooltip="formatMessage(following ? extraMessages.unfollow : extraMessages.follow)"
                  :aria-label="formatMessage(following ? extraMessages.unfollow : extraMessages.follow)"
                  @click="userFollowProject(project)"
                >
                  <HeartIcon :fill="following ? 'currentColor' : 'none'" aria-hidden="true" />
                </button>
                <nuxt-link v-else v-tooltip="formatMessage(extraMessages.follow)" to="/auth/sign-in" :aria-label="formatMessage(extraMessages.follow)">
                  <HeartIcon aria-hidden="true" />
                </nuxt-link>
              </ButtonStyled>
              <ButtonStyled size="large" circular>
                <PopoutMenu
                  v-if="auth.user"
                  ref="savePopoutMenu"
                  :tooltip="
                    collections.some((x) => x.projects.includes(project.id)) ? formatMessage(extraMessages.saved) : formatMessage(extraMessages.save)
                  "
                  from="top-right"
                  :aria-label="formatMessage(extraMessages.save)"
                  :dropdown-id="`${baseId}-save`"
                >
                  <BookmarkIcon
                    aria-hidden="true"
                    :fill="
                      collections.some((x) => x.projects.includes(project.id))
                        ? 'currentColor'
                        : 'none'
                    "
                  />
                  <template #menu>
                    <input
                      v-model="displayCollectionsSearch"
                      type="text"
                      :placeholder="formatMessage(extraMessages.searchCollectionsPlaceholder)"
                      class="search-input menu-search"
                    />
                    <div v-if="collections.length > 0" class="collections-list text-primary">
                      <Checkbox
                        v-for="option in collections
                          .slice()
                          .sort((a, b) => a.name.localeCompare(b.name))"
                        :key="option.id"
                        :model-value="option.projects.includes(project.id)"
                        class="popout-checkbox"
                        @update:model-value="() => onUserCollectProject(option, project.id)"
                      >
                        {{ option.name }}
                      </Checkbox>
                    </div>
                    <div v-else class="menu-text">
                      <p class="popout-text">{{ formatMessage(extraMessages.noCollectionsFound) }}</p>
                    </div>
                    <button
                      class="btn collection-button"
                      @click="
                        (event) => {
                          $refs.savePopoutMenu?.hide({ restoreFocus: false });
                          $refs.modal_collection.show(event);
                        }
                      "
                    >
                      <PlusIcon aria-hidden="true" />
                      {{ formatMessage(extraMessages.createNewCollection) }}
                    </button>
                  </template>
                </PopoutMenu>
                <nuxt-link v-else v-tooltip="formatMessage(extraMessages.save)" to="/auth/sign-in" :aria-label="formatMessage(extraMessages.save)">
                  <BookmarkIcon aria-hidden="true" />
                </nuxt-link>
              </ButtonStyled>
              <template #fallback>
                <ButtonStyled size="large" circular>
                  <button
                    v-if="auth.user"
                    v-tooltip="formatMessage(extraMessages.follow)"
                    :aria-label="formatMessage(extraMessages.follow)"
                    @click="userFollowProject(project)"
                  >
                    <HeartIcon aria-hidden="true" />
                  </button>
                  <nuxt-link v-else v-tooltip="formatMessage(extraMessages.follow)" to="/auth/sign-in" :aria-label="formatMessage(extraMessages.follow)">
                    <HeartIcon aria-hidden="true" />
                  </nuxt-link>
                </ButtonStyled>
                <ButtonStyled size="large" circular>
                  <nuxt-link v-tooltip="formatMessage(extraMessages.save)" to="/auth/sign-in" :aria-label="formatMessage(extraMessages.save)">
                    <BookmarkIcon aria-hidden="true" />
                  </nuxt-link>
                </ButtonStyled>
              </template>
            </ClientOnly>
            <ButtonStyled v-if="auth.user && currentMember" size="large" circular>
              <nuxt-link
                v-tooltip="formatMessage(extraMessages.settings)"
                :to="`/${project.project_type}/${project.slug ? project.slug : project.id}/settings`"
              >
                <SettingsIcon aria-hidden="true" />
              </nuxt-link>
            </ButtonStyled>
            <ButtonStyled size="large" circular type="transparent">
              <OverflowMenu
                :tooltip="formatMessage(extraMessages.moreOptions)"
                :options="[
                  {
                    id: 'analytics',
                    link: `/${project.project_type}/${project.slug ? project.slug : project.id}/settings/analytics`,
                    hoverOnly: true,
                    shown: auth.user && !!currentMember,
                  },
                  {
                    divider: true,
                    shown: auth.user && !!currentMember,
                  },
                  {
                    id: 'moderation-checklist',
                    action: () => (showModerationChecklist = true),
                    color: 'orange',
                    hoverOnly: true,
                    shown:
                      auth.user &&
                      tags.staffRoles.includes(auth.user.role) &&
                      !showModerationChecklist,
                  },
                  {
                    divider: true,
                    shown:
                      auth.user &&
                      tags.staffRoles.includes(auth.user.role) &&
                      !showModerationChecklist,
                  },
                  {
                    id: 'report',
                    action: () =>
                      auth.user ? reportProject(project.id) : navigateTo('/auth/sign-in'),
                    color: 'red',
                    hoverOnly: true,
                    shown: !isActualMember,
                  },
                  { id: 'copy-id', action: () => copyId() },
                ]"
                :aria-label="formatMessage(extraMessages.moreOptions)"
                :dropdown-id="`${baseId}-more-options`"
              >
                <MoreVerticalIcon aria-hidden="true" />
                <template #analytics>
                  <ChartIcon aria-hidden="true" />
                  {{ formatMessage(extraMessages.analytics) }}
                </template>
                <template #moderation-checklist>
                  <ScaleIcon aria-hidden="true" />
                  {{ formatMessage(extraMessages.reviewProject) }}
                </template>
                <template #report>
                  <ReportIcon aria-hidden="true" />
                  {{ formatMessage(extraMessages.report) }}
                </template>
                <template #copy-id>
                  <ClipboardCopyIcon aria-hidden="true" />
                  {{ formatMessage(extraMessages.copyId) }}
                </template>
              </OverflowMenu>
            </ButtonStyled>
          </template>
        </ProjectHeader>
        <ProjectMemberHeader
          v-if="currentMember"
          :project="project"
          :versions="versions"
          :current-member="currentMember"
          :is-settings="route.name.startsWith('type-id-settings')"
          :route-name="route.name"
          :set-processing="setProcessing"
          :collapsed="collapsedChecklist"
          :toggle-collapsed="() => (collapsedChecklist = !collapsedChecklist)"
          :all-members="allMembers"
          :update-members="updateMembers"
          :auth="auth"
          :tags="tags"
        />
        <MessageBanner v-if="project.status === 'low_quality'" message-type="warning" class="mb-4">
          {{ formatMessage(extraMessages.lowQualityBanner, { title: project.title }) }}

        </MessageBanner>
        <MessageBanner v-if="project.status === 'archived'" message-type="warning" class="mb-4">
          {{ formatMessage(extraMessages.archivedBanner, { title: project.title }) }}

        </MessageBanner>
      </div>
      <div class="normal-page__sidebar">
        <ProjectSidebarCompatibility
          :project="project"
          :tags="tags"
          class="card flex-card experimental-styles-within"
        />
        <!-- <AdPlaceholder
          v-if="
            (!auth.user || !isPermission(auth.user.badges, 1 << 0) || flags.showAdsWithPlus) &&
            tags.approvedStatuses.includes(project.status)
          "
        />
        -->
        <ProjectSidebarLinks
          :project="project"
          :link-target="$external()"
          class="card flex-card experimental-styles-within"
        />
        <ProjectSidebarCreators
          :organization="organization"
          :members="members"
          :org-link="(slug) => `/organization/${slug}`"
          :user-link="(username) => `/user/${username}`"
          class="card flex-card experimental-styles-within"
        />
        <!-- TODO: Finish license modal and enable -->
        <ProjectSidebarDetails
          v-if="false"
          :project="project"
          :has-versions="versions.length > 0"
          :link-target="$external()"
          class="card flex-card experimental-styles-within"
        />
        <div class="card flex-card experimental-styles-within">
          <h2>{{ formatMessage(detailsMessages.title) }}</h2>
          <div class="details-list">
            <div class="details-list__item">
              <BookTextIcon aria-hidden="true" />
              <div>
                {{ formatMessage(extraMessages.licensedLabel) }}
                <a
                  v-if="project.license.url"
                  class="text-link hover:underline"
                  :href="project.license.url"
                  :target="$external()"
                  rel="noopener nofollow ugc"
                >
                  {{ licenseIdDisplay }}
                  <ExternalIcon aria-hidden="true" class="external-icon ml-1 mt-[-1px] inline" />
                </a>
                <span
                  v-else-if="
                    project.license.id === 'LicenseRef-All-Rights-Reserved' ||
                    !project.license.id.includes('LicenseRef')
                  "
                  class="text-link hover:underline"
                  @click="(event) => getLicenseData(event)"
                >
                  {{ licenseIdDisplay }}
                </span>
                <span v-else>{{ licenseIdDisplay }}</span>
              </div>
            </div>
            <div
              v-if="aiUsageKind"
              v-tooltip="aiUsageTooltip"
              class="details-list__item cursor-help"
              :style="aiUsageKind === 'created' ? 'color: var(--color-orange)' : undefined"
            >
              <SparklesIcon aria-hidden="true" />
              <div>
                {{ aiUsageLabel }}
              </div>
            </div>
            <div
              v-if="project.approved"
              v-tooltip="formatDateTime(project.approved)"
              class="details-list__item"
            >
              <CalendarIcon aria-hidden="true" />
              <div>
                {{ formatMessage(detailsMessages.published, { date: publishedDate }) }}
              </div>
            </div>
            <div
              v-else
              v-tooltip="formatDateTime(project.published)"
              class="details-list__item"
            >
              <CalendarIcon aria-hidden="true" />
              <div>
                {{ formatMessage(detailsMessages.created, { date: createdDate }) }}
              </div>
            </div>
            <div
              v-if="project.status === 'processing' && project.queued"
              v-tooltip="formatDateTime(project.queued)"
              class="details-list__item"
            >
              <ScaleIcon aria-hidden="true" />
              <div>
                {{ formatMessage(detailsMessages.submitted, { date: submittedDate }) }}
              </div>
            </div>
            <div
              v-if="versions.length > 0 && project.updated"
              v-tooltip="formatDateTime(project.updated)"
              class="details-list__item"
            >
              <VersionIcon aria-hidden="true" />
              <div>
                {{ formatMessage(detailsMessages.updated, { date: updatedDate }) }}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="normal-page__content">
        <div class="flex flex-wrap items-center justify-between gap-2 overflow-x-auto">
          <NavTabs :links="navLinks" class="mb-4" />
        </div>
        <NuxtPage
          v-model:project="project"
          v-model:versions="versions"
          v-model:featured-versions="featuredVersions"
          v-model:members="members"
          v-model:all-members="allMembers"
          v-model:dependencies="dependencies"
          v-model:organization="organization"
          :current-member="currentMember"
          :reset-project="resetProject"
          :reset-organization="resetOrganization"
          :reset-members="resetMembers"
        :translations-data="translationsData"
        :refresh-translations="refreshTranslations"
          :route="route"
          @on-download="triggerDownloadAnimation"
        />
      </div>
    </div>
    <ModerationChecklist
      v-if="auth.user && tags.staffRoles.includes(auth.user.role) && showModerationChecklist"
      :project="project"
      :future-projects="futureProjects"
      :reset-project="resetProject"
      :opened-from-queue="openedFromModerationQueue"
      @close="showModerationChecklist = false"
    />
  </div>
</template>
<script setup>
import {
  BookmarkIcon,
  BookTextIcon,
  CalendarIcon,
  ChartIcon,
  CheckIcon,
  ClipboardCopyIcon,
  CopyrightIcon,
  AlignLeftIcon as DescriptionIcon,
  DownloadIcon,
  ExternalIcon,
  ImageIcon as GalleryIcon,
  HistoryIcon,
  MessageIcon,
  ShieldIcon,
  GameIcon,
  HeartIcon,
  InfoIcon,
  LinkIcon as LinksIcon,
  MoreVerticalIcon,
  PlusIcon,
  ReportIcon,
  ScaleIcon,
  SettingsIcon,
  SparklesIcon,
  TagsIcon,
  LanguagesIcon,
  UsersIcon,
  VersionIcon,
  WrenchIcon,
} from "@icmods/assets";
import {
  Avatar,
  useDateFormat,
  ButtonStyled,
  Checkbox,
  NewModal,
  OverflowMenu,
  PopoutMenu,
  ProjectBackgroundGradient,
  ProjectHeader,
  ProjectSidebarCompatibility,
  ProjectSidebarCreators,
  ProjectSidebarDetails,
  ProjectSidebarLinks,
  ScrollablePanel,
} from "@icmods/ui";
import VersionSummary from "@icmods/ui/src/components/version/VersionSummary.vue";
import {
  formatCategory,
  isApproved,
  isRejected,
  isStaff,
  isUnderReview,
  renderString,
  hasIncompleteTranslations,
} from "@icmods/utils";
import { navigateTo } from "#app";
// TODO: There should be Horizon, but we haven't those...
import HorizonIcon from "~/assets/images/logo.svg?component";
import Accordion from "~/components/ui/Accordion.vue";
import AdPlaceholder from "~/components/ui/AdPlaceholder.vue";
import AutomaticAccordion from "~/components/ui/AutomaticAccordion.vue";
import Badge from "~/components/ui/Badge.vue";
import Breadcrumbs from "~/components/ui/Breadcrumbs.vue";
import CollectionCreateModal from "~/components/ui/CollectionCreateModal.vue";
import MessageBanner from "~/components/ui/MessageBanner.vue";
import ModerationChecklist from "~/components/ui/ModerationChecklist.vue";
import NavStack from "~/components/ui/NavStack.vue";
import NavStackItem from "~/components/ui/NavStackItem.vue";
import NavTabs from "~/components/ui/NavTabs.vue";
import ProjectMemberHeader from "~/components/ui/ProjectMemberHeader.vue";
import { userCollectProject } from "~/composables/user.js";
import { reportProject } from "~/utils/report-helpers.ts";

const data = useNuxtApp();
const route = useNativeRoute();
const vintl = useVIntl();
const { formatMessage } = vintl;
const { formatDateTime } = useDateFormat();
const formatRelativeTime = useRelativeTime();
const baseId = useId();

const auth = await useAuth();
const user = await useUser();

const tags = useTags();
const flags = useFeatureFlags();
const cosmetics = useCosmetics();

const settingsModal = ref();
const downloadModal = ref();
const overTheTopDownloadAnimation = ref();

const userSelectedGameVersion = ref(null);
const userSelectedPlatform = ref(null);

const currentGameVersion = computed(() => {
  return (
    userSelectedGameVersion.value ||
    (project.value.game_versions.length === 1 && project.value.game_versions[0])
  );
});

const possibleGameVersions = computed(() => {
  return versions.value
    .filter((x) => !currentPlatform.value || x.loaders.includes(currentPlatform.value))
    .flatMap((x) => x.game_versions);
});

const possiblePlatforms = computed(() => {
  return versions.value
    .filter((x) => !currentGameVersion.value || x.game_versions.includes(currentGameVersion.value))
    .flatMap((x) => x.loaders);
});

const currentPlatform = computed(() => {
  return (
    userSelectedPlatform.value || (project.value.loaders.length === 1 && project.value.loaders[0])
  );
});

function installWithApp() {
  setTimeout(() => {
    getHorizonAccordion.value.open();
  }, 1500);
}

const gameVersionAccordion = ref();
const platformAccordion = ref();
const getHorizonAccordion = ref();

const extraMessages = defineMessages({
  settings: { id: "project.nav.settings", defaultMessage: "Settings" },
  projects: { id: "project.nav.projects", defaultMessage: "Projects" },
  projectSettings: { id: "project.settings.title", defaultMessage: "Project settings" },
  general: { id: "project.settings.general", defaultMessage: "General" },
  tags: { id: "project.settings.tags", defaultMessage: "Tags" },
  localization: { id: "project.settings.localization", defaultMessage: "Localization" },
  license: { id: "project.settings.license", defaultMessage: "License" },
  links: { id: "project.settings.links", defaultMessage: "Links" },
  members: { id: "project.settings.members", defaultMessage: "Members" },
  view: { id: "project.settings.view", defaultMessage: "View" },
  analytics: { id: "project.settings.analytics", defaultMessage: "Analytics" },
  upload: { id: "project.settings.upload", defaultMessage: "Upload" },
  loadingLicense: { id: "project.license.loading", defaultMessage: "Loading license text..." },
  downloadTitle: { id: "project.download-modal.title", defaultMessage: "Download {title}" },
  installWithHorizon: { id: "project.download-modal.install-horizon", defaultMessage: "Install with Horizon" },
  dontHaveHorizon: { id: "project.download-modal.no-horizon", defaultMessage: "Don't have Horizon?" },
  or: { id: "project.download-modal.or", defaultMessage: "or" },
  gameVersionSelected: { id: "project.download-modal.game-version-selected", defaultMessage: "Game version: {version}" },
  noGameVersions: { id: "project.download-modal.no-game-versions", defaultMessage: "Error: no game versions found" },
  onlyForVersion: { id: "project.download-modal.only-for-version", defaultMessage: "{title} is only available for {version}" },
  selectGameVersion: { id: "project.download-modal.select-game-version", defaultMessage: "Select game version" },
  unsupportedVersionPlatform: { id: "project.download-modal.unsupported-version-platform", defaultMessage: "{title} does not support {version} for {platform}" },
  platformSelected: { id: "project.download-modal.platform-selected", defaultMessage: "Platform: {platform}" },
  selectPlatform: { id: "project.download-modal.select-platform", defaultMessage: "Select platform" },
  unsupportedPlatformVersion: { id: "project.download-modal.unsupported-platform-version", defaultMessage: "{title} does not support {platform} for {version}" },
  noVersionsForFilter: { id: "project.download-modal.no-versions", defaultMessage: "No versions available for {version} and {platform}." },
  download: { id: "project.action.download", defaultMessage: "Download" },
  follow: { id: "project.action.follow", defaultMessage: "Follow" },
  unfollow: { id: "project.action.unfollow", defaultMessage: "Unfollow" },
  save: { id: "project.action.save", defaultMessage: "Save" },
  saved: { id: "project.action.saved", defaultMessage: "Saved" },
  searchCollectionsPlaceholder: { id: "project.collections.search-placeholder", defaultMessage: "Search collections..." },
  noCollectionsFound: { id: "project.collections.empty", defaultMessage: "No collections found." },
  createNewCollection: { id: "project.collections.create-new", defaultMessage: "Create new collection" },
  moreOptions: { id: "project.action.more-options", defaultMessage: "More options" },
  reviewProject: { id: "project.action.review", defaultMessage: "Review project" },
  report: { id: "project.action.report", defaultMessage: "Report" },
  copyId: { id: "project.action.copy-id", defaultMessage: "Copy ID" },
  lowQualityBanner: { id: "project.banner.low-quality", defaultMessage: "{title} is marked as low quality and is accessible by direct link only. It is hidden from search results and the homepage carousel." },
  archivedBanner: { id: "project.banner.archived", defaultMessage: "{title} has been archived. {title} will not receive any further updates unless the author decides to unarchive the project." },
  licensedLabel: { id: "project.about.details.licensed-label", defaultMessage: "Licensed" },
  commentsTab: { id: "project.comments.title", defaultMessage: "Comments" },
  changelogTab: { id: "project.changelog.title", defaultMessage: "Changelog" },
  projectUpdatedTitle: { id: "project.notification.updated.title", defaultMessage: "Project updated" },
  projectUpdatedText: { id: "project.notification.updated.text", defaultMessage: "Your project has been updated." },
  iconUpdatedTitle: { id: "project.notification.icon-updated.title", defaultMessage: "Project icon updated" },
  iconUpdatedText: { id: "project.notification.icon-updated.text", defaultMessage: "Your project's icon has been updated." },
  errorTitle: { id: "common.error.title", defaultMessage: "An error occurred" },
  pageNotFound: { id: "error.page-not-found", defaultMessage: "The page could not be found" },
  projectNotFound: { id: "project.error.not-found", defaultMessage: "Project not found" },
  typeModWord: { id: "project-type.mod.singular", defaultMessage: "mod" },
  typeModpackWord: { id: "project-type.modpack.singular", defaultMessage: "modpack" },
  typeServerWord: { id: "project-type.server.singular", defaultMessage: "server" },
  seoTitle: { id: "project.seo.title", defaultMessage: "{title} - Minecraft {type}" },
  seoDescription: { id: "project.seo.description", defaultMessage: "{description} - Download the Minecraft {type} {title} by {author} on Inner Core Mods" },
  seoUnknownAuthor: { id: "project.seo.unknown-author", defaultMessage: "a Creator" },
});

const detailsMessages = defineMessages({
  title: {
    id: "project.about.details.title",
    defaultMessage: "Details",
  },
  licensed: {
    id: "project.about.details.licensed",
    defaultMessage: "Licensed {license}",
  },
  created: {
    id: "project.about.details.created",
    defaultMessage: "Created {date}",
  },
  submitted: {
    id: "project.about.details.submitted",
    defaultMessage: "Submitted {date}",
  },
  published: {
    id: "project.about.details.published",
    defaultMessage: "Published {date}",
  },
  updated: {
    id: "project.about.details.updated",
    defaultMessage: "Updated {date}",
  },
  aiDriven: {
    id: "project.about.details.ai_usage.ai_driven",
    defaultMessage: "Assisted with AI",
  },
  aiDrivenTooltip: {
    id: "project.about.details.ai_usage.ai_driven.tooltip",
    defaultMessage: "Development of this project is assisted by AI tools.",
  },
  vibecode: {
    id: "project.about.details.ai_usage.vibecode",
    defaultMessage: "Created with AI",
  },
  vibecodeTooltip: {
    id: "project.about.details.ai_usage.vibecode.tooltip",
    defaultMessage: "This project was primarily created using AI code generation.",
  },
});

const aiUsageKind = computed(() => {
  if (
    project.value.status === "low_quality" ||
    project.value.ai_usage === "vibecode" ||
    project.value.ai_usage === "dumpcode"
  ) {
    return "created";
  }
  if (project.value.ai_usage === "ai-driven") {
    return "assisted";
  }
  return null;
});

const aiUsageLabel = computed(() => {
  if (aiUsageKind.value === "created") {
    return formatMessage(detailsMessages.vibecode);
  }
  if (aiUsageKind.value === "assisted") {
    return formatMessage(detailsMessages.aiDriven);
  }
  return "";
});

const aiUsageTooltip = computed(() => {
  if (aiUsageKind.value === "created") {
    return formatMessage(detailsMessages.vibecodeTooltip);
  }
  if (aiUsageKind.value === "assisted") {
    return formatMessage(detailsMessages.aiDrivenTooltip);
  }
  return "";
});

const modalLicense = ref(null);
const licenseText = ref("");

const createdDate = computed(() =>
  project.value.published ? formatRelativeTime(project.value.published) : "unknown",
);
const submittedDate = computed(() =>
  project.value.queued ? formatRelativeTime(project.value.queued) : "unknown",
);
const publishedDate = computed(() =>
  project.value.approved ? formatRelativeTime(project.value.approved) : "unknown",
);
const updatedDate = computed(() =>
  project.value.updated ? formatRelativeTime(project.value.updated) : "unknown",
);

const licenseIdDisplay = computed(() => {
  const id = project.value.license.id;

  if (id === "LicenseRef-All-Rights-Reserved") {
    return "ARR";
  } else if (id.includes("LicenseRef")) {
    return id.replaceAll("LicenseRef-", "").replaceAll("-", " ");
  } else {
    return id;
  }
});

async function getLicenseData(event) {
  modalLicense.value.show(event);

  try {
    const text = await useBaseFetch(`tag/license/${project.value.license.id}`);
    licenseText.value = text.body || "License text could not be retrieved.";
  } catch {
    licenseText.value = "License text could not be retrieved.";
  }
}

const filteredVersions = computed(() => {
  return versions.value.filter(
    (x) =>
      x.game_versions.includes(currentGameVersion.value) &&
      x.loaders.includes(currentPlatform.value),
  );
});

const filteredRelease = computed(() => {
  return filteredVersions.value.find((x) => x.version_type === "release");
});

const filteredBeta = computed(() => {
  return filteredVersions.value.find(
    (x) =>
      x.version_type === "beta" &&
      (!filteredRelease.value ||
        new Date(x.date_published).getTime() > new Date(filteredRelease.value.date_published).getTime()),
  );
});

const filteredAlpha = computed(() => {
  return filteredVersions.value.find(
    (x) =>
      x.version_type === "alpha" &&
      (!filteredRelease.value ||
        new Date(x.date_published).getTime() > new Date(filteredRelease.value.date_published).getTime()) &&
      (!filteredBeta.value ||
        new Date(x.date_published).getTime() > new Date(filteredBeta.value.date_published).getTime()),
  );
});

const messages = defineMessages({
  downloadsStat: {
    id: "project.stats.downloads-label",
    defaultMessage: "download{count, plural, one {} other {s}}",
  },
  followersStat: {
    id: "project.stats.followers-label",
    defaultMessage: "follower{count, plural, one {} other {s}}",
  },
  descriptionTab: {
    id: "project.description.title",
    defaultMessage: "Description",
  },
  galleryTab: {
    id: "project.gallery.title",
    defaultMessage: "Gallery",
  },
  versionsTab: {
    id: "project.versions.title",
    defaultMessage: "Versions",
  },
  moderationTab: {
    id: "project.moderation.title",
    defaultMessage: "Moderation",
  },
});

const displayCollectionsSearch = ref("");
const collections = computed(() =>
  user.value && user.value.collections
    ? user.value.collections.filter((x) =>
        x.name.toLowerCase().includes(displayCollectionsSearch.value.toLowerCase()),
      )
    : [],
);

if (
  !route.params.id ||
  !(
    tags.value.projectTypes.find((x) => x.id === route.params.type) ||
    route.params.type === "project"
  )
) {
  throw createError({
    fatal: true,
    statusCode: 404,
    message: formatMessage(extraMessages.pageNotFound),
  });
}

let project,
  resetProject,
  allMembers,
  resetMembers,
  dependencies,
  featuredVersions,
  versions,
  organization,
  resetOrganization,
  translationsData,
  refreshTranslations;
try {
  [
    { data: project, refresh: resetProject },
    { data: allMembers, refresh: resetMembers },
    { data: dependencies },
    { data: featuredVersions },
    { data: versions },
    { data: organization, refresh: resetOrganization },
    { data: translationsData, refresh: refreshTranslations },
  ] = await Promise.all([
    useAsyncData(`project/${route.params.id}`, () => useBaseFetch(`project/${route.params.id}${vintl.locale ? `?locale=${encodeURIComponent(String(vintl.locale))}` : ""}`), {
      transform: (project) => {
        if (project) {
          project.actualProjectType = JSON.parse(JSON.stringify(project.project_type));
          project.project_type = data.$getProjectTypeForUrl(
            project.project_type,
            project.loaders,
            tags.value,
          );
        }

        return project;
      },
    }),
    useAsyncData(
      `project/${route.params.id}/members`,
      () => useBaseFetch(`project/${route.params.id}/members`, { apiVersion: 3 }),
      {
        transform: (members) => {
          members.forEach((it, index) => {
            members[index].avatar_url = it.user.avatar_url;
            members[index].name = it.user.username;
          });

          return members;
        },
      },
    ),
    useAsyncData(`project/${route.params.id}/dependencies`, () =>
      useBaseFetch(`project/${route.params.id}/dependencies`, {}),
    ),
    useAsyncData(`project/${route.params.id}/version?featured=true`, () =>
      useBaseFetch(`project/${route.params.id}/version?featured=true`),
    ),
    useAsyncData(`project/${route.params.id}/version`, () =>
      useBaseFetch(`project/${route.params.id}/version`),
    ),
    useAsyncData(`project/${route.params.id}/organization`, () =>
      useBaseFetch(`project/${route.params.id}/organization`, { apiVersion: 3 }),
    ),
    useAsyncData(`project/${route.params.id}/translations`, () =>
      useBaseFetch(`project/${route.params.id}/translations`).catch(() => null),
    ),
  ]);

  versions = shallowRef(toRaw(versions));
  featuredVersions = shallowRef(toRaw(featuredVersions));
} catch {
  throw createError({
    fatal: true,
    statusCode: 404,
    message: formatMessage(extraMessages.projectNotFound),
  });
}

if (!project.value) {
  throw createError({
    fatal: true,
    statusCode: 404,
    message: formatMessage(extraMessages.projectNotFound),
  });
}

if (project.value.project_type !== route.params.type || route.params.id !== project.value.slug) {
  let path = route.fullPath.split("/");
  path.splice(0, 3);
  path = path.filter((x) => x);

  await navigateTo(
    `/${project.value.project_type}/${project.value.slug}${
      path.length > 0 ? `/${path.join("/")}` : ""
    }`,
    { redirectCode: 301, replace: true },
  );
}

// Members should be an array of all members, without the accepted ones, and with the user with the Owner role at the start
// The rest of the members should be sorted by role, then by name
const members = computed(() => {
  const acceptedMembers = allMembers.value.filter((x) => x.accepted);
  const owner = acceptedMembers.find((x) =>
    organization.value
      ? organization.value.members.some(
          (orgMember) => orgMember.user.id === x.user.id && orgMember.is_owner,
        )
      : x.is_owner,
  );

  const rest = acceptedMembers.filter((x) => !owner || x.user.id !== owner.user.id) || [];

  rest.sort((a, b) => {
    if (a.role === b.role) {
      return a.user.username.localeCompare(b.user.username);
    } else {
      return a.role.localeCompare(b.role);
    }
  });

  return owner ? [owner, ...rest] : rest;
});

const currentMember = computed(() => {
  let val = auth.value.user ? allMembers.value.find((x) => x.user.id === auth.value.user.id) : null;

  if (!val && auth.value.user && organization.value && organization.value.members) {
    val = organization.value.members.find((x) => x.user.id === auth.value.user.id);
  }

  if (!val && auth.value.user && tags.value.staffRoles.includes(auth.value.user.role)) {
    val = {
      team_id: project.team_id,
      user: auth.value.user,
      role: auth.value.role,
      permissions: auth.value.user.role === "admin" ? 1023 : 12,
      accepted: true,
      payouts_split: 0,
      avatar_url: auth.value.user.avatar_url,
      name: auth.value.user.username,
    };
  }

  return val;
});

const isActualMember = computed(() => {
  if (!auth.value.user) return false;
  if (allMembers.value.some((x) => x.user.id === auth.value.user.id)) return true;
  return Boolean(organization.value?.members?.some((x) => x.user.id === auth.value.user.id));
});

versions.value = data.$computeVersions(versions.value, allMembers.value);

// Q: Why do this instead of computing the versions of featuredVersions?
// A: It will incorrectly generate the version slugs because it doesn't have the full context of
//    all the versions. For example, if version 1.1.0 for Forge is featured but 1.1.0 for Fabric
//    is not, but the Fabric one was uploaded first, the Forge version would link to the Fabric
///   version
const settingsProject = computed(() => {
  const base = project.value;
  const payload = translationsData.value;
  if (!base || !payload) return base;
  const rawGalleryMap = new Map(
    (payload.source_gallery || []).map((g) => [g.raw_url || g.url, g]),
  );
  return {
    ...base,
    description: payload.source_description ?? base.description,
    body: payload.source_body ?? base.body,
    gallery: Array.isArray(base.gallery)
      ? base.gallery.map((item) => {
          const raw = rawGalleryMap.get(item.raw_url || item.url);
          return raw
            ? { ...item, title: raw.title, description: raw.description }
            : item;
        })
      : base.gallery,
  };
});

const hasIncompleteLocalization = computed(() => {
  const payload = translationsData.value;
  if (!payload || !Array.isArray(payload.translations) || payload.translations.length === 0) {
    return false;
  }
  return hasIncompleteTranslations(
    {
      description: payload.source_description ?? "",
      body: payload.source_body ?? "",
      gallery: payload.source_gallery ?? [],
      source_hash: payload.source_hash ?? null,
    },
    payload.translations,
  );
});

const featuredIds = featuredVersions.value.map((x) => x.id);
featuredVersions.value = versions.value.filter((version) => featuredIds.includes(version.id));

featuredVersions.value.sort((a, b) => {
  const aLatest = a.game_versions[a.game_versions.length - 1];
  const bLatest = b.game_versions[b.game_versions.length - 1];
  const gameVersions = tags.value.gameVersions.map((e) => e.version);
  return gameVersions.indexOf(aLatest) - gameVersions.indexOf(bLatest);
});

const projectTypeDisplay = computed(() => {
  const rawType = data.$getProjectTypeForDisplay(project.value.project_type, project.value.loaders);
  if (rawType === "mod") return formatMessage(extraMessages.typeModWord);
  if (rawType === "modpack") return formatMessage(extraMessages.typeModpackWord);
  if (rawType === "server") return formatMessage(extraMessages.typeServerWord);
  return data.$formatProjectType(rawType);
});

const following = computed(
  () =>
    user.value && user.value.follows && user.value.follows.find((x) => x.id === project.value.id),
);

const title = computed(() =>
  formatMessage(extraMessages.seoTitle, {
    title: project.value.title,
    type: projectTypeDisplay.value,
  }),
);
const description = computed(() =>
  formatMessage(extraMessages.seoDescription, {
    description: project.value.description,
    type: projectTypeDisplay.value,
    title: project.value.title,
    author:
      members.value.find((x) => x.is_owner)?.user?.username ||
      formatMessage(extraMessages.seoUnknownAuthor),
  }),
);

if (!route.name.startsWith("type-id-settings")) {
  useSeoMeta({
    title: () => title.value,
    description: () => description.value,
    ogTitle: () => title.value,
    ogDescription: () => project.value.description,
    ogImage: () => project.value.icon_url ?? "https://cdn.inner-core.org/artwork/placeholder.png",
    robots: () =>
      project.value.status === "approved" || project.value.status === "archived"
        ? "all"
        : "noindex",
  });
}

const onUserCollectProject = useClientTry(userCollectProject);

const { version, loader } = route.query;
if (version !== undefined && project.value.game_versions.includes(version)) {
  userSelectedGameVersion.value = version;
}
if (loader !== undefined && project.value.loaders.includes(loader)) {
  userSelectedPlatform.value = loader;
}

watch(downloadModal, (modal) => {
  if (!modal) return;

  // route.hash returns everything in the hash string, including the # itself
  if (route.hash === "#download") {
    modal.show();
  }
});

async function setProcessing() {
  startLoading();

  try {
    await useBaseFetch(`project/${project.value.id}`, {
      method: "PATCH",
      body: {
        status: "processing",
      },
    });

    project.value.status = "processing";
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(extraMessages.errorTitle),
      text: err?.data?.description || err,
      type: "error",
    });
  }

  stopLoading();
}

async function patchProject(resData, quiet = false) {
  let result = false;
  startLoading();

  try {
    await useBaseFetch(`project/${project.value.id}`, {
      method: "PATCH",
      body: resData,
    });

    for (const key in resData) {
      project.value[key] = resData[key];
    }
    if (translationsData.value) {
      if ("description" in resData) translationsData.value.source_description = resData.description;
      if ("body" in resData) translationsData.value.source_body = resData.body;
    }

    if (resData.license_id) {
      project.value.license.id = resData.license_id;
    }
    if (resData.license_url) {
      project.value.license.url = resData.license_url;
    }

    result = true;
    if (!quiet) {
      data.$notify({
        group: "main",
        title: formatMessage(extraMessages.projectUpdatedTitle),
        text: formatMessage(extraMessages.projectUpdatedText),
        type: "success",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(extraMessages.errorTitle),
      text: err?.data?.description || err,
      type: "error",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  stopLoading();

  return result;
}

async function patchIcon(icon) {
  let result = false;
  startLoading();

  try {
    await useBaseFetch(
      `project/${project.value.id}/icon?ext=${
        icon.type.split("/")[icon.type.split("/").length - 1]
      }`,
      {
        method: "PATCH",
        body: icon,
      },
    );
    await resetProject();
    result = true;
    data.$notify({
      group: "main",
      title: formatMessage(extraMessages.iconUpdatedTitle),
      text: formatMessage(extraMessages.iconUpdatedText),
      type: "success",
    });
  } catch (err) {
    data.$notify({
      group: "main",
      title: formatMessage(extraMessages.errorTitle),
      text: err?.data?.description || err,
      type: "error",
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  stopLoading();
  return result;
}

async function updateMembers() {
  allMembers.value = await useAsyncData(
    `project/${route.params.id}/members`,
    () => useBaseFetch(`project/${route.params.id}/members`),
    {
      transform: (members) => {
        members.forEach((it, index) => {
          members[index].avatar_url = it.user.avatar_url;
          members[index].name = it.user.username;
        });

        return members;
      },
    },
  );
}

async function copyId() {
  await navigator.clipboard.writeText(project.value.id);
}

const collapsedChecklist = ref(false);

const showModerationChecklist = ref(false);
const openedFromModerationQueue = ref(false);
const futureProjects = ref([]);
if (import.meta.client && history && history.state && history.state.showChecklist) {
  showModerationChecklist.value = true;
  openedFromModerationQueue.value = true;
  futureProjects.value = history.state.projects ?? [];
}

function closeDownloadModal(event) {
  downloadModal.value.hide(event);
  userSelectedPlatform.value = null;
  userSelectedGameVersion.value = null;
}

function triggerDownloadAnimation() {
  overTheTopDownloadAnimation.value = true;
  setTimeout(() => (overTheTopDownloadAnimation.value = false), 500);
}

function onDownload(event) {
  triggerDownloadAnimation();
  setTimeout(() => {
    closeDownloadModal(event);
  }, 400);
}

const navLinks = computed(() => {
  const projectUrl = `/${project.value.project_type}/${project.value.slug ? project.value.slug : project.value.id}`;

  return [
    {
      label: formatMessage(messages.descriptionTab),
      href: projectUrl,
      icon: markRaw(DescriptionIcon),
    },
    {
      label: formatMessage(messages.galleryTab),
      href: `${projectUrl}/gallery`,
      icon: markRaw(GalleryIcon),
      shown: project.value.gallery.length > 0 || !!currentMember.value,
    },
    {
      label: formatMessage(extraMessages.commentsTab),
      href: `${projectUrl}/comments`,
      icon: markRaw(MessageIcon),
      shown: isApproved(project.value),
    },
    {
      label: formatMessage(extraMessages.changelogTab),
      href: `${projectUrl}/changelog`,
      icon: markRaw(HistoryIcon),
      shown: versions.value.length > 0,
    },
    {
      label: formatMessage(messages.versionsTab),
      href: `${projectUrl}/versions`,
      icon: markRaw(VersionIcon),
      shown: versions.value.length > 0 || !!currentMember.value,
      subpages: [`${projectUrl}/version/`],
    },
    {
      label: formatMessage(messages.moderationTab),
      href: `${projectUrl}/moderation`,
      icon: markRaw(ShieldIcon),
      shown:
        !!currentMember.value &&
        (isRejected(project.value) || isUnderReview(project.value) || isStaff(auth.value.user)),
    },
  ];
});
</script>
<style lang="scss" scoped>
.settings-header {
  display: flex;
  flex-direction: row;
  gap: var(--spacing-card-sm);
  align-items: center;
  margin-bottom: var(--spacing-card-bg);

  .settings-header__icon {
    flex-shrink: 0;
  }

  .settings-header__text {
    h1 {
      font-size: var(--font-size-md);
      margin-top: 0;
      margin-bottom: var(--spacing-card-sm);
    }
  }
}

.popout-checkbox {
  padding: var(--gap-sm) var(--gap-md);
  white-space: nowrap;

  &:hover {
    filter: brightness(0.95);
  }
}

.popout-heading {
  padding: var(--gap-sm) var(--gap-md);
  padding-bottom: 0;
  font-size: var(--font-size-nm);
  color: var(--color-secondary);
}

.collection-button {
  margin: var(--gap-sm) var(--gap-md);
  white-space: nowrap;
}

.menu-text {
  padding: 0 var(--gap-md);
  font-size: var(--font-size-nm);
  color: var(--color-secondary);
}

.menu-search {
  margin: var(--gap-sm) var(--gap-md);
  width: calc(100% - var(--gap-md) * 2);
}

.collections-list {
  max-height: 40rem;
  overflow-y: auto;
  background-color: var(--color-bg);
  border-radius: var(--radius-md);
  margin: var(--gap-sm) var(--gap-md);
  padding: var(--gap-sm);
}

.normal-page__info:empty {
  display: none;
}

:deep(.accordion-with-bg) {
  @apply rounded-2xl bg-bg p-2;
  --scrollable-pane-bg: var(--color-bg);
}

.over-the-top-download-animation {
  position: fixed;
  z-index: 100;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  pointer-events: none;
  scale: 0.5;
  transition: all 0.5s ease-out;
  opacity: 1;

  &.animation-hidden {
    scale: 0.8;
    opacity: 0;

    .animation-ring-1 {
      width: 25rem;
      height: 25rem;
    }
    .animation-ring-2 {
      width: 50rem;
      height: 50rem;
    }
    .animation-ring-3 {
      width: 100rem;
      height: 100rem;
    }
  }

  > div {
    position: relative;
    display: flex;
    justify-content: center;
    align-items: center;
    width: fit-content;
    height: fit-content;

    > * {
      position: absolute;
      scale: 1;
      transition: all 0.2s ease-out;
      width: 20rem;
      height: 20rem;
    }
  }
}

@media (hover: none) and (max-width: 767px) {
  .horizon-section {
    display: none;
  }
}
</style>
