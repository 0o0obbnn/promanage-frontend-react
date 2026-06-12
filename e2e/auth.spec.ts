import { test, expect } from '@playwright/test';

test.describe('Authentication Flows', () => {
  test('should show login page and validate fields', async ({ page }) => {
    await page.goto('/auth/login');
    await expect(page).toHaveTitle(/ProManage/);

    await expect(page.locator('#email')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();

    // Validate blank inputs
    await page.click('button[type="submit"]');
    await expect(page.locator('text=请输入邮箱地址')).toBeVisible();
    await expect(page.locator('text=请输入密码')).toBeVisible();
  });

  test('should successfully register a new user', async ({ page }) => {
    const timestamp = Date.now();
    const testEmail = `e2e_${String(timestamp).slice(-8)}@example.com`;

    // Mock register API response
    await page.route('**/api/v1/auth/register', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          code: 200,
          message: 'success',
          data: {
            id: 1,
            email: testEmail,
            realName: 'E2E Test User'
          }
        })
      });
    });

    await page.goto('/auth/register');
    await page.fill('#email', testEmail);
    await page.fill('#password', 'TestPassword123!');
    await page.click('button[type="submit"]');

    // Check redirection to login on success
    await expect(page).toHaveURL(/.*\/auth\/login/);
  });

  test('should redirect unauthorized user visiting /dashboard to login page', async ({ page }) => {
    // Since the backend might not have the user registered during the test or needs a mock,
    // we can test that visiting /dashboard redirects to /auth/login for unauthorized access
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/.*\/auth\/login/);
  });
});
