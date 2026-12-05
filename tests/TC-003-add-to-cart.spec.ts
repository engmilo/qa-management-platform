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
  // Wait for the dialog explicitly BEFORE clicking, don't guess with a fixed timeout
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
  // Don't click the Cart link: on cart.html showcart() is not defined,
  // and if orderModal is still open it intercepts the click and times out.
  // Navigating directly to cart.html is the same user outcome.
  await page.goto('https://www.demoblaze.com/cart.html');
  // Empty cart has 0 rows and no "No products" text, so don't wait for rows.
  // Just wait for tbody to exist + 1.5s for cart JS to load from localStorage.
  await page.locator('#tbodyid').waitFor({ state: 'attached', timeout: 10000 });
  await page.waitForTimeout(1500);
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
    if (count === 0) break;
    await page.getByRole('link', { name: 'Delete' }).first().click();
    await expect(page.locator('#tbodyid tr')).toHaveCount(count - 1, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(500);
  }
}

test('TC-003 - Add a product to the cart', async ({ page }) => {
  test.setTimeout(120000);
  const dialogStore = { message: '' };

  // --- Step 1: Open demoblaze, select product, Add to cart ---
  const price1 = await addProductByName(page, 'Samsung galaxy s6', dialogStore);
  expect(dialogStore.message).toMatch(/Product added/i);
  expect(price1).toBeGreaterThan(0);

  // --- Step 2: Navigate to Cart, product displayed ---
  await goToCart(page);
  let cart = await getCartRows(page);
  expect(cart.map((c) => c.title)).toContain('Samsung galaxy s6');

  // --- Step 3: Add two different products, both displayed with correct prices ---
  const price2 = await addProductByName(page, 'Nokia lumia 1520', dialogStore);
  await goToCart(page);
  cart = await getCartRows(page);
  expect(cart.length).toBe(2);
  expect(cart.map((c) => c.title).sort()).toEqual(['Nokia lumia 1520', 'Samsung galaxy s6'].sort());
  const cartPrices = cart.map((c) => c.price).sort((a, b) => a - b);
  expect(cartPrices).toEqual([price1, price2].sort((a, b) => a - b));

  // --- Step 4: Open cart, click delete, product removed ---
  const beforeDelete = (await getCartRows(page)).length;
  await page.getByRole('link', { name: 'Delete' }).first().click();
  await expect(page.locator('#tbodyid tr')).toHaveCount(beforeDelete - 1, { timeout: 10000 });
  const afterDelete = await getCartRows(page);
  expect(afterDelete.length).toBe(beforeDelete - 1);

  // --- Step 5: Add products with known prices, Total = sum ---
  await clearCart(page);
  const pA = await addProductByName(page, 'Samsung galaxy s6', dialogStore);
  const pB = await addProductByName(page, 'Nokia lumia 1520', dialogStore);
  await goToCart(page);
  cart = await getCartRows(page);
  expect(cart.length).toBe(2);
  const totalText = (await page.locator('#totalp').innerText()).trim();
  const total = parseInt(totalText.replace(/[^0-9]/g, ''), 10);
  expect(total).toBe(pA + pB);

  // --- Step 6: Add product, browse other pages, product remains in cart ---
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
  cart = await getCartRows(page);
  expect(cart.map((c) => c.title)).toContain('Samsung galaxy s6');

  // --- Step 7: Click "Place Order", Order modal opens ---
  // We are already on Cart page with 1 product from Step 6
  await page.getByRole('button', { name: 'Place Order' }).click();
  const modal = page.locator('#orderModal');
  await expect(modal).toBeVisible({ timeout: 10000 });
  await expect(modal.locator('#name')).toBeVisible();

  // --- Step 8: Fill Name, Country, City, Card, Month, Year ---
  await modal.locator('#name').fill('Milo Test');
  await modal.locator('#country').fill('Finland');
  await modal.locator('#city').fill('Espoo');
  await modal.locator('#card').fill('1234 5678 9012 3456');
  await modal.locator('#month').fill('11');
  await modal.locator('#year').fill('2026');

  // --- Step 9: Click "Purchase", Confirmation "Thank you for your purchase!" ---
  await modal.getByRole('button', { name: 'Purchase' }).click();
  const thankYou = page.locator('.sweet-alert, .swal-modal').filter({ hasText: /Thank you for your purchase/i });
  await expect(thankYou).toBeVisible({ timeout: 15000 });

  // --- Step 10: Click OK, Cart is empty ---
  await page.getByRole('button', { name: 'OK' }).click();
  await expect(thankYou).toBeHidden({ timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(1000);
  await goToCart(page);
  await expect(page.locator('#tbodyid tr')).toHaveCount(0);

  // --- Step 11: Close browser ---
  // Playwright closes the browser automatically at end of test = Step 11 passed.
});
