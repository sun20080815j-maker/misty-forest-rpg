const { test, expect } = require('@playwright/test');

test('desktop Chromium: create character, move and save', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://127.0.0.1:4173');
  await page.locator('#heroName').fill('测试旅人');
  await page.locator('#begin').click();
  await expect(page.locator('#game')).toBeVisible();
  await expect(page.locator('#who')).toContainText('测试旅人');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(650);
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('mistyForestSave') || 'null'));
  expect(save).not.toBeNull();
  expect(errors).toEqual([]);
});

test('Android-sized touch emulation: touch movement works without horizontal overflow', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 393, height: 873 },
    deviceScaleFactor: 2.75,
    isMobile: true,
    hasTouch: true
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://127.0.0.1:4173');
  await page.locator('#begin').tap();
  await expect(page.locator('#game')).toBeVisible();
  await expect(page.locator('[data-move="right"]')).toBeVisible();
  await page.locator('[data-move="right"]').tap();
  await page.waitForTimeout(650);
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('mistyForestSave') || 'null'));
  expect(save).not.toBeNull();
  expect(save.hero.x).toBeGreaterThan(300);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBeFalsy();
  expect(errors).toEqual([]);
  await context.close();
});
