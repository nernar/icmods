import { createRouter, createWebHistory } from 'vue-router'
import * as Pages from '@/pages'
import * as Project from '@/pages/project'
import * as Instance from '@/pages/instance'
import * as Library from '@/pages/library'

/**
 * Configures application routing. Add page to pages/index and then add to route table here.
 */
export default new createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      redirect: '/library',
    },
    // {
    //   path: '/',
    //   name: 'Home',
    //   component: Pages.Index,
    //   meta: {
    //     breadcrumb: [{ name: 'Home' }],
    //   },
    // },
    {
      path: '/browse/modpack',
      beforeEnter: (to) => {
        if (!to.query.i) {
          return { path: '/library/discovery', query: to.query }
        }
      },
      component: Pages.Browse,
    },
    {
      path: '/browse/:projectType',
      name: 'Discover mods',
      component: Pages.Browse,
      meta: {
        breadcrumb: [{ name: 'Discover mods' }],
      },
    },
    {
      path: '/library',
      name: 'Modpacks',
      component: Library.Index,
      meta: {
        breadcrumb: [{ name: 'Modpacks' }],
      },
      children: [
        {
          path: '',
          name: 'Installed',
          component: Library.Overview,
        },
        {
          path: 'downloaded',
          name: 'Downloaded',
          component: Library.Downloaded,
        },
        {
          path: 'custom',
          name: 'Custom',
          component: Library.Custom,
        },
        {
          path: 'discovery',
          name: 'Discovery',
          component: Library.Discovery,
        },
        // {
        //   path: 'archived',
        //   name: 'Archived',
        //   component: Library.Archived,
        // },
      ],
    },
    {
      path: '/project/:id',
      name: 'Project',
      component: Project.Index,
      props: true,
      children: [
        {
          path: '',
          name: 'Description',
          component: Project.Description,
          meta: {
            useContext: true,
            breadcrumb: [{ name: '?Project' }],
          },
        },
        {
          path: 'versions',
          name: 'Versions',
          component: Project.Versions,
          meta: {
            useContext: true,
            breadcrumb: [{ name: '?Project', link: '/project/{id}/' }, { name: 'Versions' }],
          },
        },
        {
          path: 'version/:version',
          name: 'Version',
          component: Project.Version,
          props: true,
          meta: {
            useContext: true,
            breadcrumb: [
              { name: '?Project', link: '/project/{id}/' },
              { name: 'Versions', link: '/project/{id}/versions' },
              { name: '?Version' },
            ],
          },
        },
        {
          path: 'gallery',
          name: 'Gallery',
          component: Project.Gallery,
          meta: {
            useContext: true,
            breadcrumb: [{ name: '?Project', link: '/project/{id}/' }, { name: 'Gallery' }],
          },
        },
        {
          path: 'comments',
          name: 'Comments',
          component: Project.Comments,
          meta: {
            useContext: true,
            breadcrumb: [{ name: '?Project', link: '/project/{id}/' }, { name: 'Comments' }],
          },
        },
      ],
    },
    {
      path: '/user/:id',
      name: 'User',
      component: Pages.User,
      meta: {
        breadcrumb: [{ name: '?User' }],
      },
    },
    {
      path: '/organization/:id',
      name: 'Organization',
      component: Pages.Organization,
      meta: {
        breadcrumb: [{ name: '?Organization' }],
      },
    },
    {
      path: '/collection/:id',
      name: 'Collection',
      component: Pages.Collection,
      meta: {
        breadcrumb: [{ name: '?Collection' }],
      },
    },
    {
      path: '/logs',
      name: 'Logs',
      component: Instance.Logs,
      meta: {
        breadcrumb: [{ name: 'Logs' }],
      },
    },
    {
      path: '/instance/:id',
      name: 'Instance',
      component: Instance.Index,
      props: true,
      children: [
        {
          path: '',
          name: 'Mods',
          component: Instance.Mods,
          meta: {
            useRootContext: true,
            breadcrumb: [{ name: '?Instance' }],
          },
        },
        {
          path: 'projects/:type',
          name: 'ModsFilter',
          component: Instance.Mods,
          meta: {
            useRootContext: true,
            breadcrumb: [{ name: '?Instance' }],
          },
        },

        {
          path: 'project/:projectPath',
          name: 'InstanceProject',
          component: Instance.Project.Index,
          props: true,
          children: [
            {
              path: 'config',
              name: 'ProjectConfig',
              component: Instance.Project.Config,
              props: true,
              meta: {
                useRootContext: true,
                breadcrumb: [
                  { name: '?Instance', link: '/instance/{id}/' }, 
                  { name: '?InstanceProject' }, 
                  { name: 'Config' }
                ],
              },
            }
          ]
        },
      ],
    },
  ],
  linkActiveClass: 'router-link-active',
  linkExactActiveClass: 'router-link-exact-active',
  scrollBehavior() {
    // Sometimes Vue's scroll behavior is not working as expected, so we need to manually scroll to top (especially on Linux)
    document.querySelector('.app-viewport')?.scrollTo(0, 0)
    return {
      el: '.app-viewport',
      top: 0,
    }
  },
})
