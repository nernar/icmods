import { defineStore } from 'pinia'
import {
  add_project_from_version,
  check_installed,
  get,
  get_projects,
  list,
  remove_project,
} from '@/helpers/profile.js'
import { handleError, useNotifications } from '@/store/notifications.js'
import { formatAppMessage } from '@/helpers/locale.js'
import { get_project, get_version_many } from '@/helpers/cache.js'
import { getGameVersion } from '@/helpers/utils.js'
import { create_profile_and_install as packInstall } from '@/helpers/pack.js'
import { trackEvent } from '@/helpers/analytics.js'

export const useInstall = defineStore('installStore', {
  state: () => ({
    installConfirmModal: null,
    modInstallModal: null,
    incompatibilityWarningModal: null,
  }),
  actions: {
    setInstallConfirmModal(ref) {
      this.installConfirmModal = ref
    },
    showInstallConfirmModal(project, version_id, onInstall) {
      this.installConfirmModal.show(project, version_id, onInstall)
    },
    setIncompatibilityWarningModal(ref) {
      this.incompatibilityWarningModal = ref
    },
    showIncompatibilityWarningModal(instance, project, versions, onInstall) {
      this.incompatibilityWarningModal.show(instance, project, versions, onInstall)
    },
    setModInstallModal(ref) {
      this.modInstallModal = ref
    },
    showModInstallModal(project, versions, onInstall) {
      this.modInstallModal.show(project, versions, onInstall)
    },
  },
})

export const install = async (projectId, versionId, instancePath, source, callback = () => {}) => {
  const notifications = useNotifications()
  const project = await get_project(projectId, 'must_revalidate').catch(handleError)
  if (!project) {
    callback(null)
    return
  }

  const launcherVersion = await getGameVersion()
  const supportedVersions = Array.isArray(project.game_versions) ? project.game_versions : []
  if (
    project.has_native_libs &&
    launcherVersion &&
    supportedVersions.length > 0 &&
    !supportedVersions.includes(launcherVersion)
  ) {
    notifications.addNotification({
      title: formatAppMessage('install.error.incompatible-mod.title', 'Incompatible mod'),
      text: formatAppMessage(
        'install.error.incompatible-mod.text',
        '{title} contains native libraries and is not compatible with your current pack architecture.',
        { title: project.title },
      ),
      type: 'error',
    })
    callback(null)
    return
  }

  if (project.project_type === 'modpack') {
    const version = versionId ?? project.versions[project.versions.length - 1]
    const packs = (await list().catch(handleError)) ?? []

    if (packs.length === 0 || !packs.find((pack) => pack.linked_data?.project_id === project.id)) {
      try {
        await packInstall(project.id, version, project.title, project.icon_url)
      } catch (err) {
        handleError(err)
        callback(null)
        return
      }

      notifications.addNotification({
        title: formatAppMessage('install.success.modpack-installed.title', 'Modpack installed'),
        text: formatAppMessage(
          'install.success.modpack-installed.text',
          '{title} has been installed.',
          { title: project.title },
        ),
        type: 'success',
      })

      trackEvent('PackInstall', {
        id: project.id,
        version_id: version,
        title: project.title,
        source,
      })

      callback(version)
    } else {
      const installStore = useInstall()
      installStore.showInstallConfirmModal(project, version, callback)
    }
  } else {
    if (instancePath) {
      const [instance, instanceProjects, versions] = await Promise.all([
        get(instancePath).catch(handleError),
        get_projects(instancePath).catch(handleError),
        get_version_many(project.versions, 'must_revalidate').catch(handleError),
      ])

      const safeVersions = Array.isArray(versions) ? versions : []
      if (!instance || safeVersions.length === 0) {
        callback(null)
        return
      }

      const projectVersions = [...safeVersions].sort(
        (a, b) => new Date(b.date_published).getTime() - new Date(a.date_published).getTime(),
      )

      let version
      if (versionId) {
        version = projectVersions.find((x) => x.id === versionId)
      } else {
        version = projectVersions.find(
          (v) =>
            v.game_versions.includes(instance.game_version) &&
            (project.project_type === 'mod'
              ? v.loaders.includes(instance.loader) || v.loaders.includes('minecraft')
              : true),
        )
      }

      if (!version) {
        version = projectVersions[0]
      }

      if (
        version.game_versions.includes(instance.game_version) &&
        (project.project_type === 'mod'
          ? version.loaders.includes(instance.loader) || version.loaders.includes('minecraft')
          : true)
      ) {
        for (const [path, file] of Object.entries(instanceProjects ?? {})) {
          if (file.metadata && file.metadata.project_id === project.id) {
            await remove_project(instance.path, path)
          }
        }

        try {
          await add_project_from_version(instance.path, version.id)
          await installVersionDependencies(instance, version)
        } catch (err) {
          handleError(err)
          callback(null)
          return
        }

        notifications.addNotification({
          title: formatAppMessage('install.success.project-installed.title', 'Project installed'),
          text: formatAppMessage(
            'install.success.project-installed.text',
            '{title} has been added to {instance}.',
            { title: project.title, instance: instance.name },
          ),
          type: 'success',
        })

        trackEvent('ProjectInstall', {
          loader: instance.loader,
          game_version: instance.game_version,
          id: project.id,
          project_type: project.project_type,
          version_id: version.id,
          title: project.title,
          source,
        })

        callback(version.id)
      } else {
        const installStore = useInstall()
        installStore.showIncompatibilityWarningModal(instance, project, projectVersions, callback)
      }
    } else {
      const rawVersions =
        (await get_version_many(project.versions, 'must_revalidate').catch(handleError)) ?? []
      if (rawVersions.length === 0) {
        callback(null)
        return
      }
      const versions = [...rawVersions].sort(
        (a, b) => new Date(b.date_published).getTime() - new Date(a.date_published).getTime(),
      )

      const installStore = useInstall()
      installStore.showModInstallModal(project, versions, callback)
    }
  }

  // If project is modpack:
  //   - We check all available instances if modpack is already installed
  //     If true: show confirmation modal
  //     If false: install it (latest version if passed version is null)
  // If project is mod:
  //   - If instance is selected:
  //        - If project is already installed
  //          We first uninstall the project
  //        - If no version is selected, we look check the instance for versions to select based on the versions
  //            - If there are no versions, we show the incompat modal
  //        - If a version is selected, and the version is incompatible, we show the incompat modal
  //   - Version is inarlled, as well as version dependencies
}

export const installVersionDependencies = async (profile, version) => {
  for (const dep of version.dependencies ?? []) {
    if (dep.dependency_type !== 'required') continue
    if (dep.version_id) {
      if (
        dep.project_id &&
        (await check_installed(profile.path, dep.project_id).catch(handleError))
      )
        continue
      await add_project_from_version(profile.path, dep.version_id)
    } else {
      if (
        dep.project_id &&
        (await check_installed(profile.path, dep.project_id).catch(handleError))
      )
        continue

      const depProject = await get_project(dep.project_id, 'must_revalidate').catch(handleError)
      if (!depProject || !depProject.versions) continue

      const rawDepVersions =
        (await get_version_many(depProject.versions, 'must_revalidate').catch(handleError)) ?? []
      const depVersions = [...rawDepVersions].sort(
        (a, b) => new Date(b.date_published).getTime() - new Date(a.date_published).getTime(),
      )

      const latest = depVersions.find(
        (v) => v.game_versions.includes(profile.game_version) && v.loaders.includes(profile.loader),
      )
      if (latest) {
        await add_project_from_version(profile.path, latest.id).catch(handleError)
      }
    }
  }
}
