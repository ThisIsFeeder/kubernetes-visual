// Layout: metrics not clipped and no horizontal page scroll.
import { test, expect } from '@playwright/test';
import { open, go } from './helpers.mjs';

test('metric cards fit and the page does not scroll sideways', async ({ page }) => {
  await open(page, 'intro-1');
  const steps = await page.evaluate(() => window.__dbg.L().map(l => `${l.id}-1`));
  for (const h of steps) {
    await go(page, h);
    const r = await page.evaluate(() => ({
      hscroll: document.documentElement.scrollWidth > window.innerWidth + 1,
      cut: [...document.querySelectorAll('#mets .met')].some(m => m.scrollWidth > m.clientWidth + 1),
    }));
    expect(r.hscroll, `${h}: horizontal scroll`).toBe(false);
    expect(r.cut, `${h}: metric clipped`).toBe(false);
  }
});

test('side menu: edge handle collapses; icon column with tooltips, submenu per module and » to open', async ({ page }) => {
  await page.setViewportSize({ width: 1344, height: 800 });
  const errors = await open(page, 'scaling-1', 'en');
  const stage = async () => (await page.locator('.stage').boundingBox()).width;
  const before = await stage();
  await expect(page.locator('#rail')).toBeHidden();
  const h = page.locator('#sideH');
  await expect(h).toBeVisible();                                  // always visible, no mouse needed
  const y0 = (await h.boundingBox()).y;
  await page.mouse.wheel(0, 600);
  await expect.poll(async () => Math.round((await h.boundingBox()).y)).toBe(Math.round(y0)); // does not move with scrolling
  await page.mouse.wheel(0, -600);
  // hover raise only with a mouse; on touch screens hover does not "stick" (emil-design-eng)
  const fine = await page.evaluate(() => matchMedia('(hover:hover) and (pointer:fine)').matches);
  await h.hover();
  await expect(h).toHaveCSS('opacity', fine ? '1' : '0.9');
  await expect(h).toHaveAttribute('aria-label', 'Hide the menu');
  await h.click();
  await expect(page.locator('body')).toHaveClass(/sidecol/);
  await expect(page.locator('#side')).toBeHidden();
  await expect(page.locator('#rail')).toBeVisible();
  await expect(page.locator('#railOpen')).toBeFocused();
  expect(await stage()).toBeGreaterThan(before + 150);

  // tooltip on mouse over; raise only on hover
  const m3 = page.locator('#rail .rb[data-m="2"]');
  await expect(m3).toHaveAttribute('data-tip', /^03\. Operations · \d\/7$/);
  await expect(m3).toHaveClass(/cur/);
  await page.locator('#railOpen').hover();
  if (fine) {
    await expect(page.locator('#railOpen')).not.toHaveCSS('box-shadow', 'none');
    await expect.poll(() => page.locator('#railOpen').evaluate(e => getComputedStyle(e, '::after').opacity)).toBe('1');
  } else {
    await expect(page.locator('#railOpen')).toHaveCSS('box-shadow', 'none');
    await expect.poll(() => page.locator('#railOpen').evaluate(e => getComputedStyle(e, '::after').opacity)).toBe('0');
  }

  // submenu: opens on click, focus on the current lesson, arrows, Esc
  await m3.click();
  const fly = page.locator('#fly');
  await expect(fly).toBeVisible();
  await expect(fly.locator('.les')).toHaveCount(7);
  await expect(fly.locator('.les.on')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(fly.locator('.les').nth(1)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(fly).toBeHidden();
  await expect(m3).toBeFocused();

  // clicking a lesson navigates and keeps the menu collapsed
  await m3.click();
  await fly.locator('.les', { hasText: 'When a node goes down' }).click();
  await expect(page.locator('#title')).toHaveText('When a node goes down');
  await expect(fly).toBeHidden();
  await expect(page.locator('body')).toHaveClass(/sidecol/);

  // remembers the choice; "Abrir o menu completo" opens with the module expanded
  await page.reload();
  await expect(page.locator('#rail')).toBeVisible();
  await page.locator('#rail .rb[data-m="4"]').click();
  await fly.locator('[data-full]').click();
  await expect(page.locator('body')).not.toHaveClass(/sidecol/);
  await expect(page.locator('#side details[data-m="4"]')).toHaveAttribute('open', '');

  // the [ key toggles; » opens
  await page.keyboard.press('[');
  await expect(page.locator('body')).toHaveClass(/sidecol/);
  await page.locator('#railOpen').click();
  await expect(page.locator('body')).not.toHaveClass(/sidecol/);
  expect(errors).toEqual([]);
});

test('on a narrow screen there is no handle or icon column; the ☰ still opens the drawer', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.addInitScript(() => { try { localStorage.setItem('k8s-side', '0'); } catch {} });
  await open(page, 'intro-1', 'en');
  await expect(page.locator('#sideH')).toBeHidden();
  await expect(page.locator('#rail')).toBeHidden();
  await page.locator('#menu').click();
  await expect(page.locator('#side')).toHaveClass(/open/);
});

test('"Na prova" box on mobile and desktop: tabs respond and nothing overflows the width', async ({ page }) => {
  const errors = await open(page, 'cluster-1', 'en');
  for (const id of ['cluster', 'hardening']) {
    await page.evaluate(h => { location.hash = h; }, `${id}-1`);
    const box = page.locator('#exam');
    await box.scrollIntoViewIfNeeded();
    await expect(box).toBeVisible();
    await box.locator('button[data-x="ckad"]').click();
    await expect(box.locator('button[aria-pressed="true"]')).toHaveText('CKAD');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('mock exams on mobile and desktop: nothing overflows the width', async ({ page }) => {
  const errors = await open(page, 'intro-1', 'en');
  await page.goto('/#quiz');
  await expect(page.locator('.qzc')).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await page.locator('[data-start="kcsa"]').click();
  await expect(page.locator('.qzo button')).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect(errors).toEqual([]);
});
