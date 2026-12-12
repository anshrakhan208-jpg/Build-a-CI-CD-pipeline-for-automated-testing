import { test, expect } from '@playwright/test';
import { inventoryItem, loginAsStandardUser, PRODUCTS, toCents } from './helpers';

test.describe('Inventory', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsStandardUser(page);
  });

  test('TC09 product detail page matches the inventory name and price', async ({ page }) => {
    const name = PRODUCTS.fleeceJacket;
    const card = inventoryItem(page, name);
    const listedName = (await card.locator('.inventory_item_name').textContent())?.trim();
    const listedPrice = (await card.locator('.inventory_item_price').textContent())?.trim();

    await card.locator('.inventory_item_name').click();

    await expect(page).toHaveURL(/\/inventory-item\.html\?id=\d+/);
    await expect(page.locator('.inventory_details_name')).toHaveText(listedName!);
    await expect(page.locator('.inventory_details_price')).toHaveText(listedPrice!);
    expect(listedName).toBe(name);
  });

  test('TC10 sort by price low to high gives ascending prices', async ({ page }) => {
    await page.locator('.product_sort_container').selectOption('lohi');
    await expect(page.locator('.product_sort_container')).toHaveValue('lohi');

    const prices = (await page.locator('.inventory_item_price').allTextContents()).map(toCents);

    expect(prices).toHaveLength(6);
    const expected = [...prices].sort((a, b) => a - b);
    expect(prices).toEqual(expected);
  });

  test('TC11 sort by name Z to A gives descending names', async ({ page }) => {
    await page.locator('.product_sort_container').selectOption('za');
    await expect(page.locator('.product_sort_container')).toHaveValue('za');

    const names = (await page.locator('.inventory_item_name').allTextContents()).map((n) => n.trim());

    expect(names).toHaveLength(6);
    const expected = [...names].sort((a, b) => b.localeCompare(a));
    expect(names).toEqual(expected);
  });
});
