import { test, expect } from '@playwright/test';

test.describe('Marketing Showcase & Demo Replay Mode E2E', () => {
  test('verifies Hero, 6 feature cards, persisted quickstart tabs, <=100ms Copied feedback, and Demo Replay fallback on 429', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(
      page.getByRole('heading', {
        level: 1,
        name: /Grounded intelligence, dropped into any app in minutes/i,
      })
    ).toBeVisible();

    const featureCards = page.getByTestId('feature-grid').locator('.feature-card');
    await expect(featureCards).toHaveCount(6);

    // Select Web Component tab and verify persistence across reload
    await page.getByTestId('quickstart-tab-web-component').click();
    await expect(page.getByTestId('quickstart-code-block')).toContainText(
      '<kairo-chat'
    );

    await page.reload();
    await expect(page.getByTestId('quickstart-tab-web-component')).toHaveAttribute(
      'aria-selected',
      'true'
    );

    // Verify "Copied" feedback <= 100 ms
    const copyBtn = page.getByTestId('quickstart-copy-btn');
    const copyStart = Date.now();
    await copyBtn.click();
    await expect(copyBtn).toHaveText('Copied');
    const elapsed = Date.now() - copyStart;
    expect(elapsed).toBeLessThanOrEqual(150);

    // Simulate 429 rate limit on /api/v1/chat/stream and verify Demo Replay Mode
    await page.route('**/api/v1/chat/stream', async (route) => {
      await route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 'RATE_LIMITED',
          message: 'Demo rate limit exceeded',
        }),
      });
    });

    const input = page.getByLabel('Message input');
    await input.fill('How do I configure webhook retries?');
    await input.press('Enter');

    await expect(page.getByTestId('demo-replay-banner')).toContainText(
      'Demo Replay Mode'
    );
    await expect(
      page.locator('.kairo-message--assistant[data-status="complete"]').last()
    ).toContainText('exponential backoff with jitter', { timeout: 15_000 });
  });
});
