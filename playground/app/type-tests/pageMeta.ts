/**
 * Type-level tests for the page meta that the frontendRouting feature adds.
 */
import type { PageMeta } from '#app'
import { expectType } from './helpers'
import type { IsExact } from './helpers'

// Without the augmentation, the index signature of PageMeta accepts any value.
expectType<IsExact<PageMeta['drupalFrontendRoute'], boolean | undefined>>()
