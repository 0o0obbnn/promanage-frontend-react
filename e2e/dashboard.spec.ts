import { test, expect } from '@playwright/test';

test.describe('Dashboard Layout & Role Switching', () => {
  test.beforeEach(async ({ page }) => {
    // Mock authentication login API
    await page.route('**/api/v1/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          message: 'success',
          data: {
            token: 'mock-jwt-token.payload.signature',
            refreshToken: 'mock-refresh-token',
            tokenType: 'Bearer',
            expiresIn: 3600,
            userInfo: {
              id: 1,
              username: 'admin',
              realName: 'Super Admin Operator',
              email: 'admin@promanage.com',
              status: 1,
              createTime: '',
              updateTime: '',
              roles: [{ id: 1, roleName: 'Super Admin', roleCode: 'SUPER_ADMIN' }]
            }
          }
        })
      });
    });

    // Mock permissions API
    await page.route('**/api/v1/auth/permissions', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          message: 'success',
          data: ['project:read', 'project:view', 'task:view', 'change:view', 'test:view']
        })
      });
    });

    // Mock dashboard metrics API to avoid errors
    await page.route('**/api/v1/dashboard/pm/feedback-aggregate', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          message: 'success',
          data: {
            urgentTopics: [],
            prdDrafts: [],
            experimentDecisions: [],
            competitorRadar: []
          }
        })
      });
    });

    // Mock dashboard dev API
    await page.route('**/api/v1/dashboard/dev/task-flow', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          message: 'success',
          data: {
            myTasks: [],
            prQueue: [],
            bugList: [],
            buildPipeline: [],
            agentConsole: { activeAgents: 0, suggestionsPending: 0 }
          }
        })
      });
    });
  });

  test('should log in as SUPER_ADMIN, collapse sidebar, and switch role previews', async ({ page }) => {
    // 1. Log in
    await page.goto('/auth/login');
    await page.fill('#email', 'admin@promanage.com');
    await page.fill('#password', 'SuperPassword123!');
    await page.click('button[type="submit"]');

    // 2. Redirect to dashboard (default for SUPER_ADMIN is PM/ProductManagerWorkbench)
    await expect(page).toHaveURL(/.*\/dashboard/);

    // 3. Verify sidebar and brand logo are visible
    const aside = page.locator('aside');
    await expect(aside).toBeVisible();
    await expect(page.locator('text=PROMANAGE')).toBeVisible();

    // 4. Test sidebar collapse/expand via button click
    // The sidebar has a toggle button with aria-label "折叠侧边栏" or "展开侧边栏"
    const toggleButton = page.locator('button[aria-label="折叠侧边栏"]');
    await expect(toggleButton).toBeVisible();
    await toggleButton.click();

    // Check collapsed state (width should change, aside has class or tooltip)
    await expect(page.locator('button[aria-label="展开侧边栏"]')).toBeVisible();

    // Expand it again
    await page.locator('button[aria-label="展开侧边栏"]').click();
    await expect(page.locator('button[aria-label="折叠侧边栏"]')).toBeVisible();

    // 5. Verify top bar role preview switcher (only visible to SUPER_ADMIN)
    // SUPER_ADMIN has tabs like "PM", "DEV", "QA", "EXEC", "ADMIN"
    const pmTab = page.locator('button:has-text("PM")').first();
    const devTab = page.locator('button:has-text("DEV")').first();
    const qaTab = page.locator('button:has-text("QA")').first();

    await expect(pmTab).toBeVisible();
    await expect(devTab).toBeVisible();
    await expect(qaTab).toBeVisible();

    // Switch role preview to Developer
    await devTab.click();
    
    // Developer dashboard should lazy-load and render
    await expect(page.locator('text=OPERATOR WORKBENCH')).toBeVisible();

    // Switch role preview to QA
    await qaTab.click();
    // QA dashboard should lazy-load and render
    await expect(page.locator('text=QA_LAB_SYSTEM_CONTROL')).toBeVisible();
  });
});
