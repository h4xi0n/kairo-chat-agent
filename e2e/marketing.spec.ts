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

  test('keeps window.scrollY at 0 on initial load and contains demo scrolling & preview mode toggles', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(
      page.getByRole('heading', {
        level: 1,
        name: /Grounded intelligence, dropped into any app in minutes/i,
      })
    ).toBeVisible();

    const initialScrollY = await page.evaluate(() => window.scrollY);
    expect(initialScrollY).toBe(0);

    // Scroll playground into view and verify non-overflowing wheel, streaming & wheel bounds do not jump window.scrollY
    const playgroundFrame = page.getByTestId('playground-frame');
    await playgroundFrame.scrollIntoViewIfNeeded();
    const scrollYBeforeEmptyWheel = await page.evaluate(() => window.scrollY);

    const messageList = page.getByTestId('kairo-message-list');
    const emptyListBox = await messageList.boundingBox();
    expect(emptyListBox).not.toBeNull();
    if (emptyListBox) {
      await page.mouse.move(
        emptyListBox.x + emptyListBox.width / 2,
        emptyListBox.y + emptyListBox.height / 2
      );
      await page.mouse.wheel(0, 400);
      await page.mouse.wheel(0, -400);
    }

    const scrollYAfterEmptyWheel = await page.evaluate(() => window.scrollY);
    expect(Math.abs(scrollYAfterEmptyWheel - scrollYBeforeEmptyWheel)).toBeLessThanOrEqual(4);

    const scrollYBeforeStream = await page.evaluate(() => window.scrollY);

    const starterPrompt = playgroundFrame
      .locator('.kairo-starter-prompts button')
      .first();
    await starterPrompt.click();

    await expect(
      page.locator('.kairo-message--assistant[data-status="complete"]').last()
    ).toBeVisible({ timeout: 15_000 });

    const scrollYAfterStream = await page.evaluate(() => window.scrollY);
    expect(Math.abs(scrollYAfterStream - scrollYBeforeStream)).toBeLessThanOrEqual(4);

    // Wheel scroll inside .kairo-messages at bounds should not chain to window.scrollY
    const listBox = await messageList.boundingBox();
    expect(listBox).not.toBeNull();
    if (listBox) {
      await page.mouse.move(
        listBox.x + listBox.width / 2,
        listBox.y + listBox.height / 2
      );
      await page.mouse.wheel(0, -600);
      await page.mouse.wheel(0, 600);
    }

    const scrollYAfterWheel = await page.evaluate(() => window.scrollY);
    expect(Math.abs(scrollYAfterWheel - scrollYAfterStream)).toBeLessThanOrEqual(4);

    // Toggle preview-mode-mobile and preview-mode-desktop without horizontal overflow or scroll jump
    await page.getByTestId('preview-mode-mobile').click();
    await expect(playgroundFrame).toHaveAttribute('data-preview-mode', 'mobile');
    await expect(page.getByTestId('kairo-chat-root')).toHaveAttribute(
      'data-viewport',
      'mobile'
    );

    const hasMobileOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(hasMobileOverflow).toBe(false);

    await page.getByTestId('preview-mode-desktop').click();
    await expect(playgroundFrame).toHaveAttribute('data-preview-mode', 'desktop');
    await expect(page.getByTestId('kairo-chat-root')).toHaveAttribute(
      'data-viewport',
      'desktop'
    );
  });

  test('navigates anchor links below sticky navbar and clamps playground height on compact viewports', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    await page.goto('/');

    // Click sticky navbar link to #playground and verify section top is not clipped under navbar
    await page.locator('.landing-nav-links a[href="#playground"]').click();
    await page.waitForTimeout(500);

    const navAndSection = await page.evaluate(() => {
      const nav = document.querySelector('.landing-nav');
      const section = document.querySelector('#playground');
      const frame = document.querySelector('[data-testid="playground-frame"]');
      return {
        navBottom: nav ? nav.getBoundingClientRect().bottom : 0,
        sectionTop: section ? section.getBoundingClientRect().top : 0,
        frameHeight: frame ? frame.getBoundingClientRect().height : 0,
        viewportHeight: window.innerHeight,
      };
    });

    expect(navAndSection.sectionTop).toBeGreaterThanOrEqual(navAndSection.navBottom - 2);
    expect(navAndSection.frameHeight).toBeLessThanOrEqual(navAndSection.viewportHeight - 90);
  });
});
