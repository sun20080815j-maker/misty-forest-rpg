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

test('Android portrait touch emulation: joystick drag, NPC interaction and HUD', async ({ browser }) => {
  test.setTimeout(60000);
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
  await page.evaluate(() => document.querySelector('#begin').click());
  console.log('portrait: begin clicked; game hidden?', await page.locator('#game').evaluate(el => el.classList.contains('hidden')), 'page errors:', errors);
  await expect(page.locator('#game')).toBeVisible();
  await page.evaluate(() => saveGame(true));
  console.log('portrait: game started and initial save created');
  const joystick = page.locator('#mobileJoystick');
  await expect(joystick).toBeVisible();
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('mistyForestSave') || 'null'));
  const diagnostics = await page.evaluate(async () => {
    const el = document.getElementById('mobileJoystick');
    const box = el.getBoundingClientRect();
    const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
    const pointer = (type, x, y) => new PointerEvent(type, {
      bubbles: true, cancelable: true, pointerId: 17,
      pointerType: 'touch', isPrimary: true, clientX: x, clientY: y
    });
    el.dispatchEvent(pointer('pointerdown', cx, cy));
    const afterDown = { active: joystickPointer, vector: { ...joystickVector }, hero: { x: hero.x, y: hero.y } };
    window.dispatchEvent(pointer('pointermove', cx + 30, cy + 8));
    const afterMove = { active: joystickPointer, vector: { ...joystickVector }, hero: { x: hero.x, y: hero.y } };
    await new Promise(resolve => setTimeout(resolve, 850));
    const afterWait = { active: joystickPointer, vector: { ...joystickVector }, current: { ...joystickCurrent }, hero: { x: hero.x, y: hero.y } };
    window.dispatchEvent(pointer('pointerup', cx + 30, cy + 8));
    return { afterDown, afterMove, afterWait };
  });
  console.log('pointer diagnostics', diagnostics);
  await page.waitForTimeout(600);
  const after = await page.evaluate(() => { saveGame(true); return { saved: JSON.parse(localStorage.getItem('mistyForestSave') || 'null'), live: { x: hero.x, y: hero.y } }; });
  expect(before).not.toBeNull();
  expect(after.saved).not.toBeNull();
  expect(Math.hypot(after.live.x - before.hero.x, after.live.y - before.hero.y)).toBeGreaterThan(10);
  console.log('portrait: joystick moved player', before.hero.x, before.hero.y, after.live);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBeFalsy();

  // Put the avatar beside the elf to deterministically exercise the touch button.
  await page.evaluate(() => { hero.x = 145; hero.y = 135; draw(); });
  console.log('portrait: moved avatar beside elf for interaction check');
  const talk = page.locator('#npcInteract');
  await expect(talk).toBeVisible();
  await expect(talk).toBeEnabled();
  await talk.click({ force: true });
  await expect(page.locator('#npcDialog')).toBeVisible();
  console.log('portrait: NPC dialog opened');
  await expect(page.locator('#npcDialogName')).toContainText('艾琳');
  expect(errors).toEqual([]);
  await context.close();
});

test('Android landscape emulation: game fills viewport and touch controls stay on screen', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 873, height: 393 },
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
  await expect(page.locator('#mobileJoystick')).toBeVisible();
  await expect(page.locator('#attack')).toBeVisible();
  const layout = await page.locator('.layout').evaluate(el => getComputedStyle(el).gridTemplateColumns);
  expect(layout).not.toBe('none');
  const controls = await Promise.all(['#mobileJoystick', '#attack', '#skill', '#potion'].map(async selector => {
    const b = await page.locator(selector).boundingBox();
    return { selector, inside: !!b && b.x >= 0 && b.y >= 0 && b.x + b.width <= 873 && b.y + b.height <= 393 };
  }));
  expect(controls.every(item => item.inside), JSON.stringify(controls)).toBeTruthy();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBeFalsy();
  expect(errors).toEqual([]);
  await context.close();
});
