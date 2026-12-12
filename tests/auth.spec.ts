import { test, expect } from '@playwright/test';
import { login, loginAsStandardUser, USERS } from './helpers';

test.describe('Authentication', () => {
  test('TC01 valid login shows the inventory', async ({ page }) => {
    await login(page, USERS.standard);

    await expect(page).toHaveURL(/\/inventory\.html$/);
    await expect(page.locator('.title')).toHaveText('Products');
    await expect(page.locator('.inventory_list')).toBeVisible();
    await expect(page.locator('.inventory_item')).toHaveCount(6);
  });

  test('TC02 invalid password shows an error and stays on the login page', async ({ page }) => {
    await login(page, USERS.standard, 'wrong_password');

    await expect(page.locator('[data-test="error"]')).toHaveText(
      'Epic sadface: Username and password do not match any user in this service',
    );
    await expect(page).not.toHaveURL(/inventory\.html/);
    await expect(page.locator('#login-button')).toBeVisible();
  });

  test('TC07 locked-out user sees a locked-account error', async ({ page }) => {
    await login(page, USERS.locked);

    const error = page.locator('[data-test="error"]');
    await expect(error).toBeVisible();
    await expect(error).toContainText('this user has been locked out');
    await expect(page.locator('#user-name')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
    await expect(page.locator('#login-button')).toBeVisible();
    await expect(page).not.toHaveURL(/inventory\.html/);
  });

  test('TC08 log out through the menu returns to the login form', async ({ page }) => {
    await loginAsStandardUser(page);

    await page.locator('#react-burger-menu-btn').click();
    const logout = page.locator('#logout_sidebar_link');
    await expect(logout).toBeVisible();
    await logout.click();

    await expect(page.locator('#login-button')).toBeVisible();
    await expect(page.locator('#user-name')).toBeVisible();
    await expect(page).not.toHaveURL(/inventory\.html/);
  });
});
