import { test, expect } from '@playwright/test';

// TC-003 - Add a product to the cart - https://www.demoblaze.com/
// UPDATED: now 11 steps (was 7). FIX: wait for dialog explicitly, not fixed 800ms. Steps 7-10 = checkout flow merged in from old TC-005 idea.
// AUT is demoblaze.com, NOT QA Platform. Do NOT use login helper / BASE_URL.
// One Playwright test = one QA result for TC-003. Covers all 11 steps in order.

const DEMOBLAZE = 'https://www.demoblaze.com/';

async function addProductByName(page: any, productName: string, dialogStore: { message: string }): Promise<number> {
  await page.goto(DEMOBLAZE);
  await page.getByRole('link', { name: productName, exact: true }).first().click();
  await page.locator('h3.price-container').waitFor({ timeout: 15000 });
  const priceText = await page.locator('h3.price-container').innerText();
  const price = parseInt(priceText.replace(/[^0-9]/g, ''), 10);
  const dialogPromise = page.waitForEvent('dialog', { timeout: 10000 }).catch(() => null);
  await page.getByRole('link', { name: 'Add to cart' }).click();
  const dialog = await dialogPromise;
  if (dialog) {
    dialogStore.message = dialog.message();
    await dialog.accept();
  }
  await page.waitForTimeout(500);
  return price;
}

async function goToCart(page: any) {
  await page.goto('https://www.demoblaze.com/cart.html');
  await page.locator('#tbodyid').waitFor({ state: 'attached', timeout: 10000 });
  await page.waitForTimeout(1500);
}

async function waitForCartCount(page: any, expected: number, timeout = 15000) {
  await expect(async () => {
    const rows = await getCartRows(page);
    expect(rows.length).toBe(expected);
  }).toPass({ timeout });
}

async function getCartRows(page: any) {
  const rows = page.locator('#tbodyid tr');
  const count = await rows.count();
  const items: { title: string; price: number }[] = [];
  for (let i = 0; i < count; i++) {
    const title = (await rows.nth(i).locator('td').nth(1).innerText()).trim();
    const priceText = (await rows.nth(i).locator('td').nth(2).innerText()).trim();
    items.push({ title, price: parseInt(priceText.replace(/[^0-9]/g, ''), 10) });
  }
  return items;
}

async function clearCart(page: any) {
  await goToCart(page);
  for (let i = 0; i < 10; i++) {
    const count = await page.locator('#tbodyid tr').count();
    if (count === 0) {
      await page.waitForTimeout(1500);
      const count2 = await page.locator('#tbodyid tr').count();
      if (count2 === 0) break;
      continue;
    }
    await page.getByRole('link', { name: 'Delete' }).first().click();
    await expect(page.locator('#tbodyid tr')).toHaveCount(count - 1, { timeout: 15000 });
    await page.waitForTimeout(500);
  }
  await expect(page.locator('#tbodyid tr')).toHaveCount(0, { timeout: 15000 });
}

test('TC-003 - Add a product to the cart', async ({ page }) => {
  test.setTimeout(180000);
  const dialogStore = { message: '' };
  const price1 = await addProductByName(page, 'Samsung galaxy s6', dialogStore);
  expect(dialogStore.message).toMatch(/Product added/i);
  expect(price1).toBeGreaterThan(0);
  await goToCart(page);
  let cart = await getCartRows(page);
  expect(cart.map((c) => c.title)).toContain('Samsung galaxy s6');
  const price2 = await addProductByName(page, 'Nokia lumia 1520', dialogStore);
  await goToCart(page);
  await waitForCartCount(page, 2);
  cart = await getCartRows(page);
  expect(cart.length).toBe(2);
  expect(cart.map((c) => c.title).sort()).toEqual(['Nokia lumia 1520', 'Samsung galaxy s6'].sort());
  const cartPrices = cart.map((c) => c.price).sort((a, b) => a - b);
  expect(cartPrices).toEqual([price1, price2].sort((a, b) => a - b));
  const beforeDelete = (await getCartRows(page)).length;
  await page.getByRole('link', { name: 'Delete' }).first().click();
  await expect(page.locator('#tbodyid tr')).toHaveCount(beforeDelete - 1, { timeout: 10000 });
  const afterDelete = await getCartRows(page);
  expect(afterDelete.length).toBe(beforeDelete - 1);
  await clearCart(page);
  const pA = await addProductByName(page, 'Samsung galaxy s6', dialogStore);
  const pB = await addProductByName(page, 'Nokia lumia 1520', dialogStore);
  await goToCart(page);
  await waitForCartCount(page, 2);
  cart = await getCartRows(page);
  expect(cart.length).toBe(2);
  const totalText = (await page.locator('#totalp').innerText()).trim();
  const total = parseInt(totalText.replace(/[^0-9]/g, ''), 10);
  expect(total).toBe(pA + pB);
  await clearCart(page);
  await addProductByName(page, 'Samsung galaxy s6', dialogStore);
  await page.goto(DEMOBLAZE);
  await page.getByRole('link', { name: 'Laptops', exact: true }).click();
  await page.waitForTimeout(1000);
  await page.getByRole('link', { name: 'Phones', exact: true }).click();
  await page.waitForTimeout(1000);
  await page.goto(DEMOBLAZE);
  await page.waitForTimeout(1000);
  await goToCart(page);
  await waitForCartCount(page, 1);
  cart = await getCartRows(page);
  expect(cart.map((c) => c.title)).toContain('Samsung galaxy s6');
  await page.getByRole('button', { name: 'Place Order' }).click();
  const modal = page.locator('#orderModal');
  await expect(modal).toBeVisible({ timeout: 10000 });
  await expect(modal.locator('#name')).toBeVisible();
  await modal.locator('#name').fill('Milo Test');
  await modal.locator('#country').fill('Finland');
  await modal.locator('#city').fill('Espoo');
  await modal.locator('#card').fill('1234 5678 9012 3456');
  await modal.locator('#month').fill('11');
  await modal.locator('#year').fill('2026');
  await modal.getByRole('button', { name: 'Purchase' }).click();
  const thankYou = page.locator('.sweet-alert, .swal-modal').filter({ hasText: /Thank you for your purchase/i });
  await expect(thankYou).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'OK' }).click();
  await expect(thankYou).toBeHidden({ timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(1000);
  await goToCart(page);
  await expect(page.locator('#tbodyid tr')).toHaveCount(0);
});
