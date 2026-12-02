// Navigation between Aprender, CKA and CKAD; theme and language.
import { test, expect } from '@playwright/test';
import { open, hermetic } from './helpers.mjs';

test('going back from CKA/CKAD/CKS to Learn does not leave the certification panel visible', async ({ page }) => {
  await open(page, 'pods-3');
  for (const tab of ['CKA', 'CKAD', 'CKS']) {
    await page.locator(`#tabs button[data-v="${tab.toLowerCase()}"]`).click();
    await expect(page.locator('#cert')).toBeVisible();
    await page.locator('#tabs button[data-v="learn"]').click();
    await expect(page.locator('#cert')).toBeHidden();
    await expect(page).toHaveURL(/#pods-3$/);
  }
});

test('switching language changes the texts', async ({ page }) => {
  await open(page, 'pods-1', 'en');
  const en = await page.locator('#title').textContent();
  await page.locator('#langB').click();
  await page.locator('#langM button[data-l="km"]').click();
  await expect(page.locator('#title')).not.toHaveText(en);
  await expect(page.locator('html')).toHaveAttribute('lang', /km/);
});

test('keyboard arrows move steps forward and back', async ({ page }) => {
  await open(page, 'pods-1');
  await expect(page.locator('#title')).not.toBeEmpty();           // lesson loaded before the key press
  await expect(page.locator('#stepT, .step h2').first()).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/#pods-2$/);
  await page.keyboard.press('ArrowLeft');
  await expect(page).toHaveURL(/#pods-1$/);
});

test('"Na prova" box toggles CKA/CKAD and remembers the choice', async ({ page }) => {
  await open(page, 'probes-1');
  const box = page.locator('#exam');
  await box.locator('button[data-x="ckad"]').click();
  await expect(box.locator('button[data-x="ckad"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(box).toContainText('Probes and health checks');
  await page.evaluate(() => { location.hash = 'kubeadm-1'; });
  await expect(box.locator('.exno')).toContainText('CKAD');
  await page.reload();
  await expect(page.locator('#exam button[data-x="ckad"]')).toHaveAttribute('aria-pressed', 'true');
});

test('"Na prova" box has a CKS tab with hints where the topic appears', async ({ page }) => {
  await open(page, 'rbac-1');
  const box = page.locator('#exam');
  await box.locator('button[data-x="cks"]').click();
  await expect(box.locator('button[data-x="cks"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(box).toContainText('automountServiceAccountToken');
  await page.evaluate(() => { location.hash = 'pods-1'; });
  await expect(box.locator('.exno')).toContainText('CKS');
});

test('downloads only the texts of the language in use; the other only on switch (ADR-003)', async ({ page }) => {
  const got = [];
  page.on('request', r => { const m = /\/i18n\/(\w+)\.js$/.exec(r.url()); if (m) got.push(m[1]); });
  await open(page, 'pods-1', 'km');
  await expect(page.locator('#title')).not.toBeEmpty();
  expect(got.sort()).toEqual(['km', 'labels']);
  await page.locator('#langB').click();
  await page.locator('#langM button[data-l="en"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(got.sort()).toEqual(['en', 'km', 'labels']);
  await expect(page.locator('#title')).toHaveText(/Pod/);
});

for (const [lang, path, title] of [['km', 'km/lesson/nodefail/', 'ពេល node ដាច់'], ['en', 'en/lesson/nodefail/', 'When a node goes down']]) {
  test(`the lesson's static page opens the interactive version in its language (${lang}, ADR-005)`, async ({ page }) => {
    await hermetic(page);
    await page.addInitScript(() => { try { localStorage.setItem('k8s-lang', 'xx'); } catch {} });
    await page.goto('/' + path);
    await expect(page.locator('h1')).toHaveText(title);
    await expect(page.locator('section.st')).toHaveCount(12);
    await page.locator('a.cta').first().click();
    await expect(page).toHaveURL(/#nodefail-1$/);
    await expect(page.locator('#title')).toHaveText(title);
  });
}

// Regression (report from 2026-11-28): tabs stuck in lessons with a hint for a single exam.
const exam = page => page.locator('#exam');
const pressed = page => exam(page).locator('button[aria-pressed="true"]');
for (const id of ['cluster', 'nodefail']) {
  test(`“Na prova” em ${id}-1: opens on CKA and the CKAD/CKS tabs respond`, async ({ page }) => {
    const errors = await open(page, `${id}-1`, 'en');
    await expect(pressed(page)).toHaveText('CKA');
    await expect(exam(page).locator('ul li').first()).toBeVisible();
    await exam(page).locator('button[data-x="ckad"]').click();
    await expect(pressed(page)).toHaveText('CKAD');
    await expect(exam(page).locator('.exno')).toHaveText('This lesson has no specific CKAD tips. Tips available for: CKA.');
    await exam(page).locator('button[data-x="cks"]').click();
    await expect(pressed(page)).toHaveText('CKS');
    await expect(exam(page).locator('.exno')).toContainText('CKS');
    await page.keyboard.press('ArrowRight');                       // another step of the same lesson: keeps the choice
    await expect(page).toHaveURL(new RegExp(`#${id}-2$`));
    await expect(pressed(page)).toHaveText('CKS');
    await exam(page).locator('button[data-x="cka"]').click();
    await expect(pressed(page)).toHaveText('CKA');
    await expect(exam(page).locator('ul li').first()).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('module 06: the 5 lessons have the box with CKS hints, and CKA/CKAD show "no hints"', async ({ page }) => {
  const errors = await open(page, 'hardening-1', 'en');
  for (const id of ['hardening', 'system', 'isolation', 'supply', 'runtime']) {
    await page.evaluate(h => { location.hash = h; }, `${id}-1`);
    await expect(exam(page)).toBeVisible();
    await expect(pressed(page)).toHaveText('CKS');
    await expect(exam(page).locator('ul li').first()).toBeVisible();
  }
  await exam(page).locator('button[data-x="cka"]').click();
  await expect(pressed(page)).toHaveText('CKA');
  await expect(exam(page).locator('.exno')).toHaveText('This lesson has no specific CKA tips. Tips available for: CKS.');
  expect(errors).toEqual([]);
});

test('exam choice persists across lessons and after reloading; English language', async ({ page }) => {
  await open(page, 'pods-1', 'en');
  await exam(page).locator('button[data-x="ckad"]').click();
  await page.evaluate(() => { location.hash = 'storage-1'; });
  await expect(pressed(page)).toHaveText('CKAD');
  await page.reload();
  await expect(pressed(page)).toHaveText('CKAD');
  await page.evaluate(() => { location.hash = 'cluster-1'; });           // CKA only: opens on it without losing the saved choice
  await expect(pressed(page)).toHaveText('CKA');
  await exam(page).locator('button[data-x="ckad"]').click();
  await expect(exam(page).locator('.exno')).toHaveText('This lesson has no specific CKAD tips. Tips available for: CKA.');
  await page.evaluate(() => { location.hash = 'review-1'; });
  await expect(pressed(page)).toHaveText('CKAD');
  await exam(page).locator('button[data-x="cka"]').click();
  await expect(exam(page).locator('ul li').first()).toContainText('The CKA is hands-on');
});

test('all lessons, KM and EN: "Na prova" box only where there are hints and the 3 tabs respond', async ({ page }) => {
  test.setTimeout(120000);
  for (const lang of ['km', 'en']) {
    const errors = await open(page, 'intro-1', lang);
    const lessons = await page.evaluate(() => L.map(l => ({ id: l.id, tips: { cka: !!l.exam, ckad: !!l.examD, cks: !!l.examS } })));
    expect(lessons).toHaveLength(27);
    for (const { id, tips } of lessons) {
      await page.evaluate(h => { location.hash = h; }, `${id}-1`);
      await expect(page.locator('#title')).not.toBeEmpty();
      const any = tips.cka || tips.ckad || tips.cks;
      if (!any) { await expect(exam(page), `${lang} ${id}`).toBeHidden(); continue; }
      await expect(exam(page), `${lang} ${id}`).toBeVisible();
      for (const k of ['ckad', 'cks', 'cka']) {
        await exam(page).locator(`button[data-x="${k}"]`).click();
        await expect(pressed(page), `${lang} ${id} ${k}`).toHaveText(k.toUpperCase());
        await expect(exam(page).locator(tips[k] ? 'ul li' : '.exno').first(), `${lang} ${id} ${k}`).toBeVisible();
      }
    }
    expect(errors, lang).toEqual([]);
  }
});

// Layout review (2026-11-28): no sideways scroll or text overflowing boxes, from tablet to 2560 screens.
for (const [w, h] of [[1024, 768], [1280, 720], [1366, 768], [1920, 1080], [2560, 1440]]) {
  test(`layout ${w}×${h}: no sideways scroll; long texts wrap inside the boxes`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const errors = await open(page, 'hardening-5', 'en');                 // has “authentication.anonymous.enabled:”
    for (const hash of ['hardening-5', 'sim/nodefail', 'quiz', 'cks']) {
      await page.evaluate(x => { location.hash = x; }, hash);
      await page.waitForTimeout(300);
      const r = await page.evaluate(() => {
        const de = document.documentElement;
        const vis = e => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden';
        const over = [...document.querySelectorAll('.panel *, .exam *, #cert *')]
          .filter(e => !(e instanceof SVGElement) && vis(e) && getComputedStyle(e).overflowX === 'visible' && e.scrollWidth > e.clientWidth + 6)
          .map(e => (e.textContent || '').trim().slice(0, 40));
        return { hs: de.scrollWidth > de.clientWidth, over };
      });
      expect(r.hs, `${hash}: sideways scroll`).toBe(false);
      expect(r.over, `${hash}: text overflowing`).toEqual([]);
    }
    expect(errors).toEqual([]);
  });
}

test('collapsed menu stays in front of the content (tooltips visible)', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.addInitScript(() => { try { localStorage.setItem('k8s-side', '0'); } catch {} });
  await open(page, 'hardening-5', 'en');
  await expect(page.locator('#rail')).toBeVisible();
  expect(await page.locator('#rail').evaluate(e => +getComputedStyle(e).zIndex)).toBeGreaterThan(0);
});

// Layout review 2 (report from 2026-11-28, Mac): "Lesson X of 27" ran underneath the language button.
// Measured with the real JetBrains Mono (served locally by the helper), not with the fallback font.
const barHits = page => page.evaluate(() => {
  const kids = [...document.querySelector('.bar').children].filter(e => e.offsetParent && getComputedStyle(e).display !== 'none');
  const out = [], n = e => e.id || e.className;
  for (let i = 0; i < kids.length; i++) {
    const a = kids[i].getBoundingClientRect();
    if (a.right > innerWidth + 1) out.push('fora da tela: ' + n(kids[i]));
    if (!kids[i].matches('.search') && kids[i].scrollWidth > kids[i].clientWidth + 6) out.push('texto estourando: ' + n(kids[i]));
    for (let j = i + 1; j < kids.length; j++) {
      const c = kids[j].getBoundingClientRect();
      if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) out.push(n(kids[i]) + ' × ' + n(kids[j]));
    }
  }
  return out;
});
for (const lang of ['km', 'en']) {
  test(`header without overlap at 14 widths (${lang})`, async ({ page }) => {
    await open(page, 'porque-1', lang);
    for (const w of [360, 420, 560, 600, 700, 760, 1024, 1240, 1286, 1366, 1470, 1512, 1600, 1728]) {
      await page.setViewportSize({ width: w, height: 800 });
      expect(await barHits(page), `width ${w}`).toEqual([]);
    }
  });
}

test('diagram shrinks in short windows so the lesson fits without scrolling', async ({ page }) => {
  await open(page, 'porque-1', 'en');
  for (const [w, h] of [[1286, 701], [1366, 768], [1440, 789], [1512, 860]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(150);
    const b = await page.locator('.stage').evaluate(e => e.getBoundingClientRect().bottom);
    expect(b, `${w}×${h}`).toBeLessThanOrEqual(h + 8);
  }
});

test('fullscreen shows the step text, navigates, hides with T and gives the card back on exit', async ({ page }) => {
  const errors = await open(page, 'probes-3', 'en');
  await page.locator('#full').click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement?.id)).toBe('dia');
  const side = page.locator('#fsside');
  await expect(side.locator('.step h2')).toHaveText(/Probe/);
  await expect(side.locator('#next')).toBeVisible();
  await expect(page.locator('#full')).toBeVisible();                 // controls do not end up under the panel
  await expect(side.locator('#exam')).toBeVisible();                // “Na prova” and the terminal also go fullscreen
  await expect(side.locator('#term')).toHaveCount(1);
  const termShown = await page.locator('#term').evaluate(e => !e.hidden);
  if (termShown) await expect(side.locator('#term .thd')).toBeVisible();
  await side.locator('#next').click();
  await expect(page).toHaveURL(/#probes-4$/);
  await expect(side.locator('.step .sh')).toContainText('4 / 11');
  await page.keyboard.press('t');
  await expect(side.locator('.step')).toBeHidden();
  await expect(page.locator('#fsTog')).toHaveText('Show the text');
  await page.keyboard.press('t');
  await expect(side.locator('.step')).toBeVisible();
  await page.evaluate(() => document.exitFullscreen());
  await expect(page.locator('.panel > .step')).toHaveCount(1);
  await expect(page.locator('#fsside .step')).toHaveCount(0);
  await expect(page.locator('#fsside .card')).toHaveCount(0);
  await expect(page.locator('.panel > #exam')).toHaveCount(1);
  expect(await page.locator('#term').evaluate(e => e.previousElementSibling?.classList.contains('stage'))).toBe(true);
  expect(errors).toEqual([]);
});
