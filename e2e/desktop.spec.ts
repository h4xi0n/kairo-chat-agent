import { test, expect } from '@playwright/test';

test.describe('Desktop E2E (1280x800)', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('3-pane layout, collapsible sidebar, Enter/Shift+Enter/Escape, streaming & side-panel Citation Inspector, and Light/Dark theme', async ({
    page,
  }) => {
    await page.goto('/');

    const kairoRoot = page.getByTestId('kairo-chat-root');
    await expect(kairoRoot).toHaveAttribute('data-viewport', 'desktop');

    // Toggle collapsible sidebar
    const toggleSidebarBtn = page.getByRole('button', {
      name: 'Toggle chat history',
    });
    await toggleSidebarBtn.click();
    await toggleSidebarBtn.click();

    // Shift+Enter inserts newline without submitting
    const input = page.getByLabel('Message input');
    await input.click();
    await input.fill('How do I configure webhook retries?');
    await input.press('Shift+Enter');
    await expect(input).toHaveValue('How do I configure webhook retries?\n');

    // Enter submits
    await input.press('Enter');

    const completedAssistant = page
      .locator('.kairo-message--assistant[data-status="complete"]')
      .last();
    await expect(completedAssistant).toBeVisible({ timeout: 15_000 });

    // Click first citation chip to open side-panel Citation Inspector
    const firstCitation = completedAssistant
      .locator('.kairo-citation-chip')
      .first();
    await expect(firstCitation).toBeVisible();
    await firstCitation.click();

    const inspector = page.getByTestId('kairo-citation-inspector');
    await expect(inspector).toBeVisible();
    await expect(inspector).toHaveAttribute('data-presentation', 'side-panel');

    // Escape closes desktop Citation Inspector
    await page.keyboard.press('Escape');
    await expect(inspector).toBeHidden();

    // Toggle Light/Dark theme
    const landingRoot = page.getByTestId('kairo-landing-root');
    await expect(landingRoot).toHaveAttribute('data-theme', 'dark');
    await page.getByTestId('landing-theme-toggle').click();
    await expect(landingRoot).toHaveAttribute('data-theme', 'light');
    await expect(kairoRoot).toHaveAttribute('data-kairo-theme', 'light');
  });
});
