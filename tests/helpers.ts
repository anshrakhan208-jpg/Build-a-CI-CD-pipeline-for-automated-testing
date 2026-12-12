import { expect, type Locator, type Page } from '@playwright/test';

export const USERS = {
  standard: 'standard_user',
  locked: 'locked_out_user',
} as const;

export const PASSWORD = 'secret_sauce';

export const PRODUCTS = {
  backpack: 'Sauce Labs Backpack',
  bikeLight: 'Sauce Labs Bike Light',
  boltShirt: 'Sauce Labs Bolt T-Shirt',
  fleeceJacket: 'Sauce Labs Fleece Jacket',
  onesie: 'Sauce Labs Onesie',
} as const;

export const CUSTOMER = {
  firstName: 'Asha',
  lastName: 'Khan',
  postalCode: '54000',
};

/** Fill in and submit the login form. */
export async function login(page: Page, username: string, password = PASSWORD) {
  await page.goto('/');
  await expect(page.locator('#login-button')).toBeVisible();
  await page.locator('#user-name').fill(username);
  await page.locator('#password').fill(password);
  await page.locator('#login-button').click();
}

/** Log in as the standard user and wait until the inventory is shown. */
export async function loginAsStandardUser(page: Page) {
  await login(page, USERS.standard);
  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(page.locator('.inventory_list')).toBeVisible();
}

/** The inventory card for a named product. */
export function inventoryItem(page: Page, name: string): Locator {
  return page.locator('.inventory_item').filter({
    has: page.locator('.inventory_item_name', { hasText: name }),
  });
}

/** Add a named product from the inventory page and wait for the button to switch. */
export async function addToCart(page: Page, name: string) {
  const item = inventoryItem(page, name);
  await item.getByRole('button', { name: 'Add to cart' }).click();
  await expect(item.getByRole('button', { name: 'Remove' })).toBeVisible();
}

export async function openCart(page: Page) {
  await page.locator('.shopping_cart_link').click();
  await expect(page).toHaveURL(/\/cart\.html$/);
  await expect(page.locator('.cart_list')).toBeVisible();
}

export function cartItem(page: Page, name: string): Locator {
  return page.locator('.cart_item').filter({
    has: page.locator('.inventory_item_name', { hasText: name }),
  });
}

/** "$29.99" -> 2999 (cents, to avoid floating point errors). */
export function toCents(text: string): number {
  const match = text.match(/(\d+)\.(\d{2})/);
  if (!match) throw new Error(`No price found in "${text}"`);
  return Number(match[1]) * 100 + Number(match[2]);
}

export async function startCheckout(page: Page) {
  await page.locator('#checkout').click();
  await expect(page).toHaveURL(/\/checkout-step-one\.html$/);
}
