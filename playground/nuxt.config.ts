import {
  acceptLanguage,
  pathPrefix,
} from 'nuxt-language-negotiation/negotiators'

// The URL of the ddev site: https://vuepal.ddev.site, or another one when a
// worktree has its own ddev project (see README.md). ddev sets it in the web
// container, where Nuxt runs.
const siteUrl = process.env.DDEV_PRIMARY_URL || 'https://vuepal.ddev.site'

export default defineNuxtConfig({
  devtools: {
    enabled: true,
  },

  runtimeConfig: {
    // Where the Nuxt server reaches Drupal. Set by NUXT_DRUPAL_URL in ddev.
    drupalUrl: 'http://localhost',
  },
  modules: [
    'nuxt-graphql-middleware',
    '../src/module',
    'nuxt-language-negotiation',
    '@nuxt/eslint',
  ],

  graphqlMiddleware: {
    autoImportPatterns: ['./app/**/*.graphql'],
    // To update schema.graphql from the test site, run
    // `ddev exec VUEPAL_DOWNLOAD_SCHEMA=1 npx nuxi prepare playground`.
    downloadSchema: !!process.env.VUEPAL_DOWNLOAD_SCHEMA,
    graphqlEndpoint: 'http://localhost/de/graphql',
    schemaPath: './../schema.graphql',

    codegenConfig: {
      skipUnusedFragments: false,
    },
  },

  imports: {
    autoImport: false,
  },

  typescript: {
    includeWorkspace: false,
  },

  experimental: {
    scanPageMeta: 'after-resolve',
  },

  languageNegotiation: {
    languages: ['de', 'en'],
    negotiators: [acceptLanguage(), pathPrefix()],
  },

  app: {
    head: {
      viewport:
        'width=device-width, height=device-height, initial-scale=1.0, user-scalable=0, minimum-scale=1.0, maximum-scale=1.0',
    },
  },

  postcss: {
    plugins: {
      'postcss-import': {},
      'postcss-mixins': {},
      'postcss-nested-import': {},
      // Nuxt imports PostCSS plugins as ES modules, which can't import a
      // directory.
      'tailwindcss/nesting/index.js': {},
      'postcss-url': {},
      tailwindcss: {},
      cssnano: {
        preset: 'default',
      },
    },
  },

  vuepal: {
    adminToolbar: {
      enabled: true,
    },
    localTasks: {
      enabled: true,
    },
    frontendRouting: {
      enabled: true,
      defaultLanguage: 'de',
      // Imported by the recipe of the test site.
      outputPath: './../drupal/recipe/config/frontend_routing.settings.yml',
    },
    drupalRoute: {
      enabled: true,
      // Every route query loads the messenger messages, see plugins/drupalRoute.ts.
      queryFragments: ['routeGlobal'],
      routeQueries: {
        nodeCanonical: {
          fragments: ['nodePage', 'nodeArticle'],
        },
        // For pages that only need the route, e.g. pages/news.vue.
        routeOnly: {},
      },
    },
    languageSwitchLinks: {
      enabled: true,
    },
    breadcrumb: {
      enabled: true,
    },
    trustedOrigins: {
      enabled: true,
      // The site on http:// is not trusted, the E2E tests use it to check the
      // redirect.
      origins: [siteUrl],
      redirectUrl: siteUrl,
    },
  },

  vite: {
    server: {
      // The dev server runs behind ddev's nginx.
      allowedHosts: [new URL(siteUrl).hostname],
    },
  },

  // Nuxt sets workspaceDir to the Git or workspace root. In the starterkit,
  // whose app is in a subfolder, its node_modules then has no nuxt.
  // type-tests/pageMeta.ts relies on the same setup here.
  workspaceDir: '.',

  compatibilityDate: '2026-03-15',

  future: {
    compatibilityVersion: 4,
  },
})
