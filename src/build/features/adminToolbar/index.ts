import { extendViteConfig } from '@nuxt/kit'
import { defineVuepalFeature } from '../defineFeature'

/**
 * The font of Gin, loaded with @font-face in css/index.css.
 */
const GIN_FONT_URL = '/themes/contrib/gin/dist/media/font/inter.woff2'

export default defineVuepalFeature<{
  /**
   * Provide additional admin toolbar icons or override existing ones.
   */
  adminToolbarIcons?: Record<string, string>
}>({
  name: 'adminToolbar',
  description:
    'Provides a component and GraphQL query to display a Drupal Admin Toolbar.',
  setup(helper, options) {
    helper
      .assertGraphqlObjectField(
        {
          extension: 'environment_indicator',
        },
        'Query',
        'activeEnvironment',
      )
      .assertGraphqlObjectField(
        {
          extension: 'entity_query',
        },
        'Query',
        'entityById',
      )
      .assertGraphqlEntityType('Menu')
      .assertGraphqlObjectField(
        {
          extension: 'menu',
        },
        'Menu',
        'links',
      )

    helper.addTemplate(
      'admin-config',
      () => {
        const icons: Record<string, string> = {
          fallback: '/themes/contrib/gin/dist/media/sprite.svg#fallback-view',
          'system.admin_content':
            '/themes/contrib/gin/dist/media/sprite.svg#content-view',
          'system.admin_structure':
            '/themes/contrib/gin/dist/media/sprite.svg#structure-view',
          'system.themes_page':
            '/themes/contrib/gin/dist/media/sprite.svg#appearance-view',
          'system.modules_list':
            '/themes/contrib/gin/dist/media/sprite.svg#extend-new-view',
          'system.admin_config':
            '/themes/contrib/gin/dist/media/sprite.svg#config-view',
          'entity.group.collection':
            '/themes/contrib/gin/dist/media/sprite.svg#group-view',
          'entity.user.collection':
            '/themes/contrib/gin/dist/media/sprite.svg#people-new-view',
          'system.admin_reports':
            '/themes/contrib/gin/dist/media/sprite.svg#reports-view',
          'help.main': '/themes/contrib/gin/dist/media/sprite.svg#help-view',
          'commerce.admin_commerce':
            '/themes/contrib/gin/dist/media/sprite.svg#commerce-view',
          '<front>': '/themes/contrib/gin/dist/media/sprite.svg#gin-view',
          'tmgmt.admin_tmgmt':
            '/themes/contrib/gin/dist/media/sprite.svg#tmgmt-view',
          ...(options?.adminToolbarIcons || {}),
        }

        return `export const adminToolbarIcons = ${JSON.stringify(icons, null, 2)}`
      },
      () => {
        return `
declare module '#vuepal-build/admin-config' {
  export const adminToolbarIcons: Record<string, string>
}
`
      },
    )

    // Vite can't resolve the URL of the font at build time, because the file is
    // served by Drupal, and warns about it in every build. It doesn't warn
    // for URLs that are external.
    extendViteConfig((config) => {
      config.build ??= {}
      config.build.rollupOptions ??= {}
      const external = config.build.rollupOptions.external
      config.build.rollupOptions.external =
        typeof external === 'function'
          ? (source, importer, isResolved) =>
              source === GIN_FONT_URL || external(source, importer, isResolved)
          : [...(external ? [external].flat() : []), GIN_FONT_URL]
    })

    helper.addComponent('VuepalAdminToolbar')
    helper.addGraphqlFile('query.adminToolbar.graphql')
  },
})
