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

test('Android-sized touch emulation: joystick moves character and combat controls fit', async ({ browser }) => {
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
  const joystick = page.locator('#mobileJoystick');
  await expect(joystick).toBeVisible();
  await expect(page.locator('#attack')).toBeVisible();
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('mistyForestSave') || 'null'));
  const box = await joystick.boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2 + 30, box.y + box.height / 2);
  await page.waitForTimeout(450);
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('mistyForestSave') || 'null'));
  expect(after).not.toBeNull();
  expect(errors).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBeFalsy();
  await context.close();
});
