import { test, expect } from '@playwright/test';
import { addToCart, cartItem, inventoryItem, loginAsStandardUser, openCart, PRODUCTS } from './helpers';

test.describe('Cart', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsStandardUser(page);
  });

  test('TC03 added product is in the cart with quantity one', async ({ page }) => {
    await addToCart(page, PRODUCTS.backpack);
    await openCart(page);

    const item = cartItem(page, PRODUCTS.backpack);
    await expect(item).toHaveCount(1);
    await expect(item.locator('.cart_quantity')).toHaveText('1');
    await expect(page.locator('.cart_item')).toHaveCount(1);
  });

  test('TC04 removed product disappears and the cart is empty', async ({ page }) => {
    await addToCart(page, PRODUCTS.bikeLight);
    await openCart(page);
    await expect(cartItem(page, PRODUCTS.bikeLight)).toHaveCount(1);

    await cartItem(page, PRODUCTS.bikeLight).getByRole('button', { name: 'Remove' }).click();

    await expect(cartItem(page, PRODUCTS.bikeLight)).toHaveCount(0);
    await expect(page.locator('.cart_item')).toHaveCount(0);
    await expect(page.locator('.shopping_cart_badge')).toHaveCount(0);
  });

  test('TC12 two distinct products show badge 2 and both names in the cart', async ({ page }) => {
    await addToCart(page, PRODUCTS.backpack);
    await addToCart(page, PRODUCTS.boltShirt);

    await expect(page.locator('.shopping_cart_badge')).toHaveText('2');

    await openCart(page);
    await expect(page.locator('.cart_item')).toHaveCount(2);
    await expect(cartItem(page, PRODUCTS.backpack)).toHaveCount(1);
    await expect(cartItem(page, PRODUCTS.boltShirt)).toHaveCount(1);
  });

  test('TC13 continue shopping returns to inventory and keeps the product', async ({ page }) => {
    await addToCart(page, PRODUCTS.onesie);
    await openCart(page);

    await page.locator('#continue-shopping').click();

    await expect(page).toHaveURL(/\/inventory\.html$/);
    await expect(page.locator('.inventory_list')).toBeVisible();
    await expect(page.locator('.shopping_cart_badge')).toHaveText('1');
    await expect(
      inventoryItem(page, PRODUCTS.onesie).getByRole('button', { name: 'Remove' }),
    ).toBeVisible();

    await openCart(page);
    await expect(cartItem(page, PRODUCTS.onesie)).toHaveCount(1);
  });
});
