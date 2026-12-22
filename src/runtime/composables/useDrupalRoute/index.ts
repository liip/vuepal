import type { HookResult } from '@nuxt/schema'
import type { RouteLocationNormalizedLoaded } from 'vue-router'
import { isRef } from '#imports'
import type { UseDrupalRoute } from './../../helpers/drupalRoute'
import {
  setupDrupalRoute,
  handleDrupalRoute,
  type DrupalRouteHookPayload,
  type UseDrupalRouteQueryInput,
} from './internal'

type Options = {
  /**
   * Don't throw error when route is not found.
   *
   * Use this for routes not serving an entity.
   */
  noError?: boolean
}

/**
 * Composable that handles the Drupal routing for 404, redirects, metatags and
 * entities.
 *
 * The composable must be called directly in the top level of the <script
 * setup> code.
 *
 * The entity is undefined, also without noError, after a redirect and when the
 * page was left before its query returned.
 */
export async function useDrupalRoute<T extends object = object>(
  queryInput: UseDrupalRouteQueryInput,
  options?: Options | null,
  providedRoute?: RouteLocationNormalizedLoaded,
): Promise<UseDrupalRoute<T | undefined>> {
  const setup = setupDrupalRoute<T>(queryInput, providedRoute)
  return handleDrupalRoute(setup, {
    noError: options?.noError,
    watch: isRef(queryInput),
  })
}

declare module '#app' {
  interface RuntimeNuxtHooks {
    /**
     * Called inside useDrupalRoute if a valid Drupal route was found.
     */
    'vuepal:drupal-route': (data: DrupalRouteHookPayload) => HookResult
  }
}
