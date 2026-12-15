import { test, expect } from '@playwright/test'
import { goto, isSpa } from './helpers'

test.describe('useDrupalRouteQuery()', () => {
  test('renders a page node', async ({ page }) => {
    await goto(page, '/de/ueber-uns')
    await expect(page.locator('.node-page h1')).toHaveText('Über uns')
  })

  test('renders an article with its own fragment', async ({ page }) => {
    await goto(page, '/en/articles/first-article')
    await expect(page.locator('.node-article h1')).toHaveText('First article')
    await expect(page.locator('.node-article .lead')).toHaveText(
      'The lead of the first article.',
    )
  })

  test('exposes the Drupal route', async ({ page }) => {
    await goto(page, '/en/articles/first-article')
    const route = page.locator('.drupal-route')
    await expect(route).toHaveAttribute(
      'data-route-name',
      'entity.node.canonical',
    )
    await expect(route).toHaveAttribute('data-entity-type', 'node')
    await expect(route).toHaveAttribute('data-entity-bundle', 'article')
    await expect(route).toHaveAttribute('data-entity-id', '3')
  })

  test('shows a 404 page for an unknown path', async ({ page }, testInfo) => {
    const response = await page.goto('/de/gibt-es-nicht')
    if (!isSpa(testInfo)) {
      expect(response?.status()).toBe(404)
    }
    await expect(page.getByText('Page not found').first()).toBeVisible()
  })

  test('shows a 404 page for a Drupal route without an entity', async ({
    page,
  }, testInfo) => {
    const response = await page.goto('/de/filter/tips')
    if (!isSpa(testInfo)) {
      expect(response?.status()).toBe(404)
    }
    await expect(page.getByText('Page not found').first()).toBeVisible()
  })

  test('shows a 404 page for an entity that no fragment of the route query covers', async ({
    page,
  }, testInfo) => {
    // A node of the event bundle, which nodeCanonical has no fragment for.
    const response = await page.goto('/de/veranstaltungen/sommerfest')
    if (!isSpa(testInfo)) {
      expect(response?.status()).toBe(404)
    }
    await expect(page.getByText('Page not found').first()).toBeVisible()
  })

  test('renders any entity with a route query without fragments', async ({
    page,
  }, testInfo) => {
    const response = await goto(page, '/de/neuigkeiten')
    if (!isSpa(testInfo)) {
      expect(response?.status()).toBe(200)
    }
    await expect(page.locator('.news-page')).toHaveText('The news page.')
    await expect(page).toHaveTitle('Neuigkeiten | vuepal')
    await expect(
      page.locator('.language-switch [hreflang="en"]'),
    ).toHaveAttribute('href', '/en/news')
  })

  test('shows a 404 page after client-side navigation', async ({ page }) => {
    await goto(page, '/de/ueber-uns')
    await page
      .locator('.navbar')
      .getByRole('link', { name: 'Not found' })
      .click()
    await expect(page.getByText('Page not found').first()).toBeVisible()
  })

  // Leaving a page before its route query has loaded unmounts the page, and
  // useAsyncData cancels the query. That is no answer from Drupal: the page
  // the visitor went to must not show a 404.
  test.describe('leaving a page before its route query has loaded', () => {
    for (const { composable, link, query } of [
      {
        composable: 'useDrupalRouteQuery()',
        link: 'Artikel',
        query: /\/query\/route\w+\?.*erster-artikel/,
      },
      {
        composable: 'useDrupalRoute() and its own query',
        link: 'Contact',
        query: /\/query\/route\?.*kontakt/,
      },
    ]) {
      test(`shows the next page with ${composable}`, async ({ page }) => {
        await goto(page, '/de/ueber-uns')
        // The query never gets an answer.
        await page.route(query, () => {})

        const navbar = page.locator('.navbar')
        await Promise.all([
          page.waitForRequest(query),
          navbar.getByRole('link', { name: link }).click(),
        ])
        await navbar.getByRole('link', { name: 'Team' }).click()
        await expect(page.locator('.node-page h1')).toHaveText('Team')
      })
    }

    // Before the first page has loaded, NuxtPage replaces the pending page in
    // the same Suspense instead of a new one, and Vue never marks the dropped
    // page as unmounted.
    test('shows the next page when the first page of an SPA is left', async ({
      page,
    }, testInfo) => {
      test.skip(!isSpa(testInfo), 'A server-rendered first page has loaded')
      const query = /\/query\/route\w+\?.*erster-artikel/
      await page.route(query, () => {})

      await Promise.all([
        page.waitForRequest(query),
        page.goto('/de/artikel/erster-artikel', { waitUntil: 'commit' }),
      ])
      await page.evaluate(() =>
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (window as any).useNuxtApp().$router.push('/de/ueber-uns/team'),
      )
      await expect(page.locator('.node-page h1')).toHaveText('Team')
    })
  })

  // A 5xx of the route query is kept: a project whose onServerError answers
  // 503 while Drupal is unavailable can show a maintenance page. Any other
  // status is a 500, so that a page that exists never shows as not found.
  for (const { status, shown } of [
    { status: 503, shown: 503 },
    { status: 404, shown: 500 },
  ]) {
    test(`shows ${shown} when the route query fails with ${status}`, async ({
      page,
    }) => {
      await goto(page, '/de/ueber-uns')
      await page.route(/\/query\/route\w+\?/, (route) =>
        route.fulfill({ status, body: '' }),
      )
      await page
        .locator('.navbar')
        .getByRole('link', { name: 'Artikel' })
        .click()
      await expect(
        page.getByText(String(shown), { exact: true }).first(),
      ).toBeVisible()
      await expect(page.getByText('Page not found')).toHaveCount(0)
    })
  }

  test('does not throw with noError for a path unknown to Drupal', async ({
    page,
  }, testInfo) => {
    const response = await goto(page, '/de/suche')
    if (!isSpa(testInfo)) {
      expect(response?.status()).toBe(200)
    }
    await expect(page.locator('.search-page')).toHaveText('The search page.')
  })
})

test.describe('vuepal:drupal-route hook', () => {
  test('receives the name and the entity of the route query', async ({
    page,
  }) => {
    await goto(page, '/en/articles/first-article')
    const hook = page.locator('.route-hook')
    await expect(hook).toHaveAttribute('data-query-name', 'nodeCanonical')
    await expect(hook).toHaveAttribute('data-entity-type', 'NodeArticle')
  })

  test('receives the entity of a route query without fragments', async ({
    page,
  }) => {
    await goto(page, '/de/neuigkeiten')
    const hook = page.locator('.route-hook')
    await expect(hook).toHaveAttribute('data-query-name', 'routeOnly')
    await expect(hook).toHaveAttribute('data-entity-type', 'NodePage')
  })

  test('receives no route query from useDrupalRoute()', async ({ page }) => {
    await goto(page, '/de/kontakt')
    await expect(page.locator('.node-page h1')).toHaveText('Kontakt')
    const hook = page.locator('.route-hook')
    await expect(hook).not.toHaveAttribute('data-query-name')
    await expect(hook).not.toHaveAttribute('data-entity-type')
  })

  // The search page passes noError, so its missing entity throws no 404 that
  // would hide a call of the hook.
  test('is not called for a page left before its route query has loaded', async ({
    page,
  }) => {
    await goto(page, '/de/ueber-uns')
    const query = /\/query\/route\w+\?.*suche/
    // The query never gets an answer.
    await page.route(query, () => {})

    const navbar = page.locator('.navbar')
    await Promise.all([
      page.waitForRequest(query),
      navbar.getByRole('link', { name: 'Search' }).click(),
    ])
    await navbar.getByRole('link', { name: 'Team' }).click()
    await expect(page.locator('.node-page h1')).toHaveText('Team')

    const paths = await page.evaluate(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      () => (window as any).useNuxtApp().$routeHookPaths,
    )
    expect(paths).toContain('/de/ueber-uns/team')
    expect(paths).not.toContain('/de/suche')
  })
})

test.describe('metatags', () => {
  test('sets title, description and canonical URL', async ({
    page,
    baseURL,
  }) => {
    await goto(page, '/de/ueber-uns')
    await expect(page).toHaveTitle('Über uns | vuepal')
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      'Wer hinter vuepal steht.',
    )
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${baseURL}/de/ueber-uns`,
    )
  })

  test('adds the schema.org JSON-LD', async ({ page, baseURL }) => {
    await goto(page, '/de/ueber-uns')
    const json = await page
      .locator('script[type="application/ld+json"]')
      .textContent()
    expect(JSON.parse(json || '{}')['@graph'][0]).toMatchObject({
      '@type': 'WebPage',
      '@id': `${baseURL}/de/ueber-uns`,
    })
  })

  test('updates after client-side navigation', async ({ page }) => {
    await goto(page, '/de/ueber-uns')
    await page.locator('.navbar').getByRole('link', { name: 'Artikel' }).click()
    await expect(page.locator('.node-article h1')).toHaveText('Erster Artikel')
    await expect(page).toHaveTitle('Erster Artikel | vuepal')
  })

  // "Über uns" has a description, "Team" has none.
  test('removes the tags of the previous page after client-side navigation', async ({
    page,
  }) => {
    await goto(page, '/de/ueber-uns')
    await expect(page.locator('meta[name="description"]')).toHaveCount(1)

    await page.locator('.navbar').getByRole('link', { name: 'Team' }).click()
    await expect(page.locator('.node-page h1')).toHaveText('Team')
    await expect(page).toHaveTitle('Team | vuepal')
    await expect(page.locator('meta[name="description"]')).toHaveCount(0)
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1)
    await expect(
      page.locator('script[type="application/ld+json"]'),
    ).toHaveCount(1)

    await page.goBack()
    await expect(page.locator('.node-page h1')).toHaveText('Über uns')
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      'Wer hinter vuepal steht.',
    )
  })

  test('updates after switching the language', async ({ page, baseURL }) => {
    await goto(page, '/de/artikel/erster-artikel')
    await page.locator('.language-switch [hreflang="en"]').click()
    await expect(page.locator('.node-article h1')).toHaveText('First article')
    await expect(page).toHaveTitle('First article | vuepal')
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `${baseURL}/en/articles/first-article`,
    )
  })
})
