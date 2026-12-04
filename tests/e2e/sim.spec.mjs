// "When a node goes down" simulator (S2, ADR-004): full flow through the UI.
import { test, expect } from '@playwright/test';
import { open } from './helpers.mjs';

const met = (page, i) => page.locator('#mets .met b').nth(i);

test('take down node-3, jump to NotReady and eviction, go back 1 s and return to the lesson', async ({ page }) => {
  const errors = await open(page, 'nodefail-1', 'en');
  await page.locator('a.chip.sim').click();
  await expect(page).toHaveURL(/#sim\/nodefail$/);
  await expect(page.locator('#title')).toHaveText('Simulator: take a node down');
  await expect(page.locator('#term')).toBeHidden();
  await expect(met(page, 1)).toHaveText('3/3');

  await page.locator('#simn button[data-n="2"]').click();        // takes it down (and starts playing)
  await page.locator('#simplay').click();                         // pauses
  await page.evaluate(() => SIMUI.sim().seek(1));                 // ensures the starting point (t=1)
  await expect(page.locator('#simf')).toContainText('node-3 went down');

  await page.locator('[data-a="next"]').click();                  // next: NotReady (last Lease at 0, 51 − 0 > 50)
  await expect(met(page, 0)).toHaveText('0:51');
  await expect(met(page, 1)).toHaveText('2/3');
  await expect(page.locator('#simf li').first()).toContainText('NotReady');

  await page.locator('[data-a="next"]').click();                  // eviction 300 s later
  await expect(met(page, 0)).toHaveText('5:51');
  await expect(met(page, 3)).toHaveText('2');
  await expect(page.locator('#simf')).toContainText('The StatefulSet won’t create another db-0');

  await page.keyboard.press('ArrowLeft');                         // goes back 1 s: exact previous state
  await expect(met(page, 0)).toHaveText('5:50');
  await expect(met(page, 3)).toHaveText('0');

  await page.locator('#simn button[data-n="2"]').click();         // powers on: new future from here
  await page.locator('#simplay').click();
  await page.evaluate(() => SIMUI.sim().seek(360));
  await expect(met(page, 1)).toHaveText('3/3');
  await expect(met(page, 3)).toHaveText('0');

  await page.locator('a[href="#nodefail-1"]').click();
  await expect(page.locator('#title')).toHaveText('When a node goes down');
  await expect(page.locator('body')).not.toHaveClass(/simmode/);
  expect(errors).toEqual([]);
});

test('simulator in English, opened directly from the link', async ({ page }) => {
  const errors = await open(page, 'nodefail-1', 'en');
  await page.goto('/#sim/nodefail');
  await expect(page.locator('#title')).toHaveText('Simulator: take a node down');
  await expect(page.locator('#simn button').first()).toHaveText('Take down node-1');
  expect(errors).toEqual([]);
});
