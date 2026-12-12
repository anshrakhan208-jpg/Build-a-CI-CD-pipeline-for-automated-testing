import { test, expect } from '@playwright/test';
import {
  addToCart,
  cartItem,
  CUSTOMER,
  inventoryItem,
  loginAsStandardUser,
  openCart,
  PRODUCTS,
  startCheckout,
  toCents,
} from './helpers';

test.describe('Checkout', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsStandardUser(page);
  });

  test('TC05 missing postal code blocks checkout with a validation message', async ({ page }) => {
    await addToCart(page, PRODUCTS.backpack);
    await openCart(page);
    await startCheckout(page);

    await page.locator('#first-name').fill(CUSTOMER.firstName);
    await page.locator('#last-name').fill(CUSTOMER.lastName);
    // Postal code deliberately left empty.
    await page.locator('#continue').click();

    await expect(page.locator('[data-test="error"]')).toHaveText('Error: Postal Code is required');
    await expect(page).toHaveURL(/\/checkout-step-one\.html$/);
    await expect(page.locator('.summary_info')).toHaveCount(0);
  });

  test('TC06 complete checkout shows the order confirmation', async ({ page }) => {
    await addToCart(page, PRODUCTS.backpack);
    await openCart(page);
    await startCheckout(page);

    await page.locator('#first-name').fill(CUSTOMER.firstName);
    await page.locator('#last-name').fill(CUSTOMER.lastName);
    await page.locator('#postal-code').fill(CUSTOMER.postalCode);
    await page.locator('#continue').click();

    await expect(page).toHaveURL(/\/checkout-step-two\.html$/);
    await page.locator('#finish').click();

    await expect(page).toHaveURL(/\/checkout-complete\.html$/);
    await expect(page.locator('.complete-header')).toHaveText('Thank you for your order!');
    await expect(page.locator('.shopping_cart_badge')).toHaveCount(0);
  });

  test('TC14 overview subtotal and total add up', async ({ page }) => {
    const chosen = [PRODUCTS.bikeLight, PRODUCTS.fleeceJacket];
    const listedCents: number[] = [];
    for (const name of chosen) {
      const price = await inventoryItem(page, name).locator('.inventory_item_price').textContent();
      listedCents.push(toCents(price!));
      await addToCart(page, name);
    }

    await openCart(page);
    await startCheckout(page);
    await page.locator('#first-name').fill(CUSTOMER.firstName);
    await page.locator('#last-name').fill(CUSTOMER.lastName);
    await page.locator('#postal-code').fill(CUSTOMER.postalCode);
    await page.locator('#continue').click();
    await expect(page).toHaveURL(/\/checkout-step-two\.html$/);

    await expect(page.locator('.cart_item')).toHaveCount(2);
    const overviewCents = (await page.locator('.cart_item .inventory_item_price').allTextContents()).map(toCents);
    const sumOfItems = overviewCents.reduce((a, b) => a + b, 0);

    const subtotal = toCents((await page.locator('.summary_subtotal_label').textContent())!);
    const tax = toCents((await page.locator('.summary_tax_label').textContent())!);
    const total = toCents((await page.locator('.summary_total_label').textContent())!);

    const byValue = (a: number, b: number) => a - b;
    expect([...overviewCents].sort(byValue)).toEqual([...listedCents].sort(byValue));
    expect(subtotal).toBe(sumOfItems);
    expect(total).toBe(subtotal + tax);
  });

  test('TC15 cancel on customer information returns to the cart with the product', async ({ page }) => {
    await addToCart(page, PRODUCTS.boltShirt);
    await openCart(page);
    await startCheckout(page);

    await page.locator('#cancel').click();

    await expect(page).toHaveURL(/\/cart\.html$/);
    await expect(cartItem(page, PRODUCTS.boltShirt)).toHaveCount(1);
    await expect(page.locator('.shopping_cart_badge')).toHaveText('1');
  });
});
