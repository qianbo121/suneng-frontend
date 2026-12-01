import { expect, test } from './fixtures/release-test';
import { getInfographic, getInfographicPages } from '../../src/lib/infographics';

const productTest = test.extend<{ animationRequests: string[] }>({
  animationRequests: async ({ page }, runTest, info) => {
    const warnings: string[] = [];
    const errors: string[] = [];
    const analytics: string[] = [];
    page.on('console', msg => { if (['warning', 'error'].includes(msg.type())) warnings.push(msg.text()); });
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/api/**', route => {
      if (route.request().method() !== 'GET') {
        analytics.push(route.request().url());
        return route.fulfill({ json: { code: 0, data: {} } });
      }
      return route.continue();
    });
    const animationRequests: string[] = [];
    page.on('request', request => {
      if (new URL(request.url()).pathname.startsWith('/animations/')) animationRequests.push(request.url());
    });
    await runTest(animationRequests);

    await info.attach('browser-warnings', { body: JSON.stringify(warnings, null, 2), contentType: 'application/json' });
    // Headless screenshots read the WebGL canvas back to the CPU. Keep those
    // driver notices in the evidence, separate from application warnings.
    const screenshotDriverNotice = /^\[\.WebGL-[^\]]+\]GL Driver Message .*GPU stall due to ReadPixels/;
    expect(warnings.filter(text => !text.includes('[Fast Refresh]') && !screenshotDriverNotice.test(text))).toEqual([]);
    expect(analytics).toEqual([]);
    expect(errors).toEqual([]);
  },
});

for (const width of [1440, 390]) {
  productTest(`product cards keep positioned images and the production-line animation plays and stops at ${width}px`, async ({ page, animationRequests }, info) => {
    productTest.setTimeout(90_000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    const cardSelector = '[data-production-line-card], [data-furnace-item]';
    async function checkStaticCards() {
      const items = page.locator(cardSelector);
      await expect(items.first()).toBeVisible();
      await expect(items.getByRole('button', { name: /play/i })).toHaveCount(0);
      await items.first().hover();
      await expect(items.locator('canvas, [data-mode="playing"], [data-furnace-animation]')).toHaveCount(0);
      expect(animationRequests).toEqual([]);
    }
    await page.goto('/en', { waitUntil: 'networkidle' });
    await checkStaticCards();
    await page.goto('/en/products', { waitUntil: 'networkidle' });
    await checkStaticCards();
    const cards = page.locator('[data-production-line-card]');
    // The carousel regroups server-rendered cards for the actual viewport. Its
    // control is enabled only after that effect, so do not scroll stale cards.
    await expect(page.getByRole('button', { name: 'Next lines', exact: true })).toBeEnabled();
    await expect(cards.first()).toBeVisible();
    for (const card of await cards.all()) {
      const poster = card.locator('a > img').first();
      await poster.scrollIntoViewIfNeeded();
      await expect.poll(() => poster.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      expect(await poster.evaluate(image => {
        const parent = image.parentElement!;
        const box = parent.getBoundingClientRect();
        const imageBox = image.getBoundingClientRect();
        return ['relative', 'absolute', 'fixed'].includes(getComputedStyle(parent).position) &&
          box.width > 0 && box.height > 0 && Math.abs(box.width - imageBox.width) <= 1 &&
          Math.abs(box.height - imageBox.height) <= 1;
      })).toBe(true);
    }
    const first = cards.first();
    await first.locator('h3 a').click();
    await expect(page).toHaveURL(/\/en\/products\/detail\/roller-mesh-belt-line$/);
    const lineControl = page.locator('button').filter({ has: page.locator('[data-mode]') }).first();
    await expect(lineControl).toHaveAttribute('aria-pressed', 'false');
    await expect(lineControl.locator('[data-ready="true"]')).toHaveCount(0);
    expect(animationRequests).toEqual([]);
    await lineControl.click();
    await expect(lineControl).toHaveAttribute('aria-pressed', 'true');
    await expect(lineControl.locator('[data-ready="true"]')).toBeVisible();
    const lineCanvas = lineControl.locator('canvas[data-stage]');
    await expect(lineCanvas).toBeVisible();
    await expect.poll(async () => Number(await lineCanvas.getAttribute('data-stage')), { timeout: 20_000 }).toBeGreaterThan(0);
    await lineControl.screenshot({ path: info.outputPath('line-playing.png') });
    await lineControl.click();
    await expect(lineControl).toHaveAttribute('aria-pressed', 'false');
  });

  productTest(`the box-furnace animation plays and stops at ${width}px`, async ({ page, animationRequests }, info) => {
    productTest.setTimeout(90_000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    await page.goto('/en/products', { waitUntil: 'networkidle' });
    const furnace = page.locator('[data-furnace-item="box-furnace"]');
    await furnace.locator('a[data-furnace-media]').click();
    await expect(page).toHaveURL(/\/en\/products\/detail\/box-furnace$/);
    const furnaceControl = page.locator('#overview figure button[aria-pressed]');
    await expect(furnaceControl).toHaveAttribute('aria-pressed', 'false');
    await expect(furnaceControl.locator('canvas')).toHaveCount(0);
    expect(animationRequests).toEqual([]);
    await furnaceControl.click();
    await expect(furnaceControl).toHaveAttribute('aria-pressed', 'true');
    const canvas = furnaceControl.locator('canvas[data-ready-ms]');
    await expect(canvas).toBeVisible();
    await expect.poll(async () => Number(await canvas.getAttribute('data-progress'))).toBeGreaterThan(0);
    await furnaceControl.screenshot({ path: info.outputPath('furnace-playing.png') });
    await furnaceControl.click();
    await expect(furnaceControl).toHaveAttribute('aria-pressed', 'false');
    await expect(furnaceControl.locator('canvas')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test(`resources navigate without blank results or local tracking at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    const analytics: string[] = [];
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/api/**', route => {
      if (route.request().method() !== 'GET') {
        analytics.push(route.request().url());
        return route.fulfill({ json: { code: 0, data: {} } });
      }
      return route.continue();
    });
    await page.goto('/en/news', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-news-id]').first()).toBeVisible();
    await page.getByRole('navigation', { name: 'Resource topics' })
      .getByRole('link', { name: 'Equipment Selection', exact: true }).click();
    await expect(page).toHaveURL(/topic=selection/);
    await expect(page.locator('[data-news-id]').first()).toBeVisible();
    await page.getByRole('searchbox').fill('annealing');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page).toHaveURL(/q=annealing/);
    await expect(page.locator('[data-news-id]').first()).toBeVisible();
    await page.screenshot({ path: info.outputPath('resources.png'), fullPage: true });
    await page.locator('[data-news-id]').first().locator('a').first().click();
    await expect(page.locator('main h1')).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(analytics).toEqual([]);
    expect(errors).toEqual([]);
  });

  test(`Chinese infographics open and return to the selected list at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    await page.goto('/zh/news');
    await page.getByRole('navigation', { name: '内容类型' })
      .getByRole('link', { name: '图文资料', exact: true }).click();
    await expect(page).toHaveURL(/format=infographic/);

    const entries = page.locator('a[href^="/zh/infographics/"]');
    await expect(entries).toHaveCount(10);
    const firstEntry = entries.first();
    const targetUrl = await firstEntry.evaluate((link: HTMLAnchorElement) => link.href);
    const title = await firstEntry.getByRole('heading', { level: 3 }).innerText();
    await firstEntry.click();
    await expect(page).toHaveURL(targetUrl);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    const slug = new URL(targetUrl).pathname.split('/').pop()!;
    const resource = getInfographic(slug, 'zh');
    if (!resource) throw new Error('Missing Chinese infographic: ' + slug);
    const expectedPages = getInfographicPages(resource);
    const posters = page.locator('main figure img');
    await expect(posters).toHaveCount(expectedPages.length);
    for (const [index, expected] of expectedPages.entries()) {
      const poster = posters.nth(index);
      await poster.scrollIntoViewIfNeeded();
      await expect.poll(() => poster.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
      const displayPath = await poster.evaluate((image: HTMLImageElement) => new URL(image.currentSrc).pathname);
      expect(displayPath).toMatch(/-\d+w\.webp$/);
      expect(displayPath.replace(/-\d+w\.webp$/, '.png')).toBe(expected.image);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    await page.getByRole('navigation', { name: '面包屑' })
      .getByRole('link', { name: '技术资料', exact: true }).click();
    await expect(page).toHaveURL(/\/zh\/news\?format=infographic$/);
    await expect(entries).toHaveCount(10);
  });
}
