import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'mobile-320', width: 320, height: 640 },
  { name: 'mobile-375', width: 375, height: 667 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'mobile-430', width: 430, height: 932 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'desktop-1920', width: 1920, height: 1080 },
];

test.describe('DevSprint End-to-End & Responsive Verification', () => {
  test('loads dashboard, persists custom task across reload, and works across routes', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Developer/ })).toBeVisible({ timeout: 15000 });

    // Navigate to Daily Planner (Monday weekday 7:30 AM + Saturday 10:00 AM & 6:30 PM Gym)
    await page.goto('/today?date=2026-12-14');
    await expect(page.getByText('Daily Planner & Timetable')).toBeVisible();
    await expect(page.getByText('7:30 AM – 7:45 AM')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'C++ basics, functions and references' })
    ).toBeVisible();

    await page.goto('/today?date=2026-12-19');
    await expect(page.getByText('10:00 AM – 10:15 AM')).toBeVisible();
    await expect(page.getByText('6:30 PM – 7:30 PM')).toBeVisible();
    await page.goto('/today?date=2026-12-14');

    await page.getByRole('button', { name: 'Add Task' }).click();
    await page.getByPlaceholder('e.g. Solve 2 LeetCode Graph problems').fill('E2E Test Persistence Task');
    await page.getByRole('button', { name: 'Create Task' }).click();
    await expect(
      page.getByRole('heading', { name: 'E2E Test Persistence Task' })
    ).toBeVisible();

    // Reload page and confirm IndexedDB persistence
    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'E2E Test Persistence Task' })
    ).toBeVisible();

    // Enforce single in-progress task rule in UI
    const status1 = page.getByLabel('Status for C++ basics, functions and references');
    const status2 = page.getByLabel('Status for E2E Test Persistence Task');
    await status1.selectOption('in_progress');
    await expect(status1).toHaveValue('in_progress');
    await status2.selectOption('in_progress');
    await expect(status2).toHaveValue('in_progress');
    await expect(status1).toHaveValue('pending');

    // Selecting Postponed prompts for a target date and moves the task off that day as Pending
    await status2.selectOption('postponed');
    await expect(page.getByRole('heading', { name: 'Postpone & Reschedule Task' })).toBeVisible();
    await page.getByLabel('Move to Date').fill('2026-12-16');
    await page.getByRole('button', { name: 'Move to 16-12-2026' }).click();
    await expect(
      page.getByRole('heading', { name: 'E2E Test Persistence Task' })
    ).toBeHidden();
    await page.goto('/today?date=2026-12-16');
    await expect(
      page.getByRole('heading', { name: 'E2E Test Persistence Task' })
    ).toBeVisible();
    await expect(page.getByLabel('Status for E2E Test Persistence Task')).toHaveValue('pending');
    await page.goto('/today?date=2026-12-14');

    // Launch task timer modal from Play button, configure duration, open/pause, and discard cleanly
    await page.getByRole('button', { name: 'Start timer' }).first().click();
    await expect(page.getByRole('heading', { name: 'Start Task Timer' })).toBeVisible();
    await page.getByLabel('Timer Duration (minutes)').fill('45');
    await expect(
      page.getByRole('checkbox', { name: /Mark task Done automatically when timer finishes/i })
    ).toBeChecked();
    await page.getByRole('button', { name: 'Start 45m Timer' }).click();
    await expect(page).toHaveURL(/\/timer$/);
    await expect(page.getByText('Auto-completes task when timer reaches 00:00')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Complete Task Manually' })).toBeVisible();
    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
    await page.getByRole('button', { name: 'Discard' }).click();
    await expect(page.getByRole('button', { name: 'Start Session' })).toBeVisible();

    // Check Roadmap 112-day, All 112 Days CRUD & Gantt view
    await page.goto('/roadmap');
    await expect(page.getByText(/All 112 days \(/)).toBeVisible();
    await page.getByRole('button', { name: 'All 112 Days' }).click();
    await expect(
      page.getByRole('button', { name: 'C++ basics, functions and references', exact: true })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Gantt View' }).click();
    await expect(page.getByText('16-Week Gantt Roadmap')).toBeVisible();

    // Check unified All Study Topics & Tasks section
    await page.goto('/topics');
    await expect(page.getByText('All Study Topics & Tasks')).toBeVisible();
    await page.getByRole('button', { name: 'Add Study Topic / Task' }).first().click();
    await page.getByPlaceholder('e.g. Revise Redis Pub/Sub & Rate Limiting').fill('E2E Unified Topic Item');
    await page.getByRole('button', { name: 'Add to Roadmap' }).click();
    await expect(page.getByText('E2E Unified Topic Item')).toBeVisible();

    // Check Daily Habits module (create habit, complete, weekly grid & stats)
    await page.goto('/habits');
    await expect(page.getByText('Daily Habits & Routine Progression')).toBeVisible();
    await page.getByRole('button', { name: 'New Habit' }).click();
    await page.getByPlaceholder('e.g. Read 10 pages / Morning Mobility').fill('E2E Morning Mobility');
    await page.getByRole('button', { name: 'Save Habit' }).click();
    await expect(page.getByText('E2E Morning Mobility')).toBeVisible();
    await page.getByRole('button', { name: '7-Day Weekly Grid' }).click();
    await expect(page.getByText('7-Day Habit Completion Grid')).toBeVisible();

    // Check DSA Tracker
    await page.goto('/dsa');
    await expect(page.getByText('Striver A2Z DSA Tracker')).toBeVisible();
    await expect(page.getByText('Topic-wise Target Progress (17 Topics)')).toBeVisible();

    // Check Study Timer & Today vs collapsed date-wise previous session history
    await page.goto('/timer');
    await expect(page.getByRole('button', { name: 'Start Session' })).toBeVisible();
    await page.getByRole('button', { name: 'Log Manual Session' }).click();
    await page.getByPlaceholder('What did you cover?').fill('E2E Today Session');
    await page.getByRole('button', { name: 'Save Session' }).click();
    await expect(page.getByText('E2E Today Session')).toBeVisible();

    await page.getByRole('button', { name: 'Log Manual Session' }).click();
    await page.locator('input[type="date"]').fill('2026-12-14');
    await page.getByPlaceholder('What did you cover?').fill('E2E Yesterday Session');
    await page.getByRole('button', { name: 'Save Session' }).click();
    await expect(page.getByText('Previous Days (1)')).toBeVisible();
    await expect(page.getByText('E2E Yesterday Session')).toBeHidden();
    await page.getByRole('button', { name: /14-12-2026/ }).click();
    await expect(page.getByText('E2E Yesterday Session')).toBeVisible();

    // Check Settings theme toggle & Cloud Sync section
    await page.goto('/settings');
    await expect(page.getByText('Cloud Sync (Private GitHub Gist)')).toBeVisible();
    await page.getByRole('button', { name: 'Light', exact: true }).click();
    await expect(page.locator('html')).toHaveClass(/light/);
    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    // Verify nested route reload & PWA manifest availability
    await page.goto('/roadmap');
    await page.reload();
    await expect(page.getByText('16-Week Preparation Roadmap')).toBeVisible();
    const manifestRes = await page.request.get('/manifest.webmanifest');
    expect(manifestRes.ok()).toBe(true);

    // Log a DSA problem & verify persistence
    await page.goto('/dsa');
    await page.getByRole('button', { name: 'Add Problem' }).click();
    await page.getByPlaceholder("e.g. Kadane's Algorithm / Max Subarray").fill('E2E Two Sum');
    await page.getByRole('button', { name: 'Save Problem' }).click();
    await expect(page.getByText('E2E Two Sum')).toBeVisible();
    await page.reload();
    await expect(page.getByText('E2E Two Sum')).toBeVisible();

    // Verify service worker registers and works offline after initial load
    await page.goto('/');
    await page.waitForTimeout(1000);
    await page.context().setOffline(true);
    await page.goto('/notes');
    await expect(page.getByText('Personal Markdown Notes')).toBeVisible();
    await page.context().setOffline(false);

    expect(consoleErrors).toEqual([]);
  });

  for (const vp of VIEWPORTS) {
    test(`zero horizontal overflow at ${vp.name} (${vp.width}x${vp.height})`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/');
      await expect(page.getByRole('heading', { name: /Developer/ })).toBeVisible({ timeout: 15000 });

      const overflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth + 1;
      });
      expect(overflow).toBe(false);

      if (vp.width < 1024) {
        await expect(page.getByLabel('Mobile bottom navigation')).toBeVisible();
      }
    });
  }
});
