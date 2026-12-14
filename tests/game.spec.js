const { test, expect } = require('@playwright/test');

test('desktop: create character, move and save', async ({ page }) => {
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

test('mobile viewport: canvas and touch controls fit screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('http://127.0.0.1:4173');
  await page.locator('#begin').click();
  await expect(page.locator('#game')).toBeVisible();
  const box = await page.locator('#world').boundingBox();
  expect(box.width).toBeLessThanOrEqual(390);
  await expect(page.locator('[data-move]').first()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBeFalsy();
});
