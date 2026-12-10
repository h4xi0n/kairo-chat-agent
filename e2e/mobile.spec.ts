import { test, expect } from '@playwright/test';

test.describe('Mobile E2E (390x844) & A11y', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('single-column chat, slide-over history drawer, bottom-sheet citations, >=48x48px touch targets, and 1.25x zoom without horizontal scroll', async ({
    page,
  }) => {
    await page.goto('/');

    const kairoRoot = page.getByTestId('kairo-chat-root');
    await expect(kairoRoot).toHaveAttribute('data-viewport', 'mobile');

    // Slide-over history drawer opens and Escape closes it
    await page.getByRole('button', { name: 'Toggle chat history' }).click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();

    // Verify >= 48x48px touch targets on Kairo controls
    const touchTargets = kairoRoot.locator('.kairo-touch-target');
    const count = await touchTargets.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const el = touchTargets.nth(i);
      if (await el.isVisible()) {
        const box = await el.boundingBox();
        if (box) {
          expect(box.width).toBeGreaterThanOrEqual(47.5);
          expect(box.height).toBeGreaterThanOrEqual(47.5);
        }
      }
    }

    // Submit query and open bottom-sheet Citation Inspector
    const input = page.getByLabel('Message input');
    await input.fill('How do I configure webhook retries?');
    await page.getByRole('button', { name: 'Send message' }).click();

    const completedAssistant = page
      .locator('.kairo-message--assistant[data-status="complete"]')
      .last();
    await expect(completedAssistant).toBeVisible({ timeout: 15_000 });

    const firstCitation = completedAssistant
      .locator('.kairo-citation-chip')
      .first();
    await firstCitation.click();

    const inspector = page.getByTestId('kairo-citation-inspector');
    await expect(inspector).toBeVisible();
    await expect(inspector).toHaveAttribute('data-presentation', 'bottom-sheet');
    await page.keyboard.press('Escape');
    await expect(inspector).toBeHidden();

    // Dynamic font scaling (1.25x) without horizontal scroll
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '125%';
    });
    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(hasOverflow).toBe(false);
  });
});
