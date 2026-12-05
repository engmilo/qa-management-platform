import { test, expect } from '@playwright/test';

// TC-003 - Add a product to the cart - https://www.demoblaze.com/
// UPDATED: now 11 steps (was 7). Steps 7-10 = checkout flow merged in from old TC-005 idea.
// AUT is demoblaze.com, NOT QA Platform. Do NOT use login helper / BASE_URL.
// One Playwright test = one QA result for TC-003. Covers all 11 steps in order.

const DEMOBLAZE = 'https://www.demoblaze.com/';

async function addProductByName(page: any, productName: string): Promise<number> {
  await page.goto(DEMOBLAZE);
  await page.getByRole('link', { name: productName, exact: true }).first().click();
  await page.locator('h3.price-container').waitFor({ timeout: 15000 });
  const priceText = await page.locator('h3.price-container').innerText();
  const price = parseInt(priceText.replace(/[^0-9]/g, ''), 10);
  await page.getByRole('link', { name: 'Add to cart' }).click();
  await page.waitForTimeout(800);
  return price;
}

async function goToCart(page: any) {
  await page.getByRole('link', { name: 'Cart', exact: true }).click();
  await page.locator('#tbodyid').waitFor({ timeout: 15000 });
}

async function getCartRows(page: any) {
  const rows = page.locator('#tbodyid tr');
  const count = await rows.count();
  const items: { title: string; price: number }[] = [];
  for (let i = 0; i < count; i++) {
    const title = (await rows.nth(i).locator('td').nth(1).innerText()).trim();
    const priceText = (await rows.nth(i).locator('td').nth(2).innerText()).trim();
    items.push({ title, price: parseInt(priceText.replace(/[^0-9]/g, ''), 10 });
  }
  return items;
}

async function clearCart(page: any) {
  await goToCart(page);
  for (let i = 0; i < 10; i++) {
    const deleteLinks = page.getByRole('link', { name: 'Delete' });
    if ((await deleteLinks.count()) === 0) break;
    await deleteLinks.first().click();
    await page.waitForTimeout(800);
  }
}

test('TC-003 - Add a product to the cart', async ({ page }) => {
  test.setTimeout(120000);
  let lastDialog = '';
  page.on('dialog', async (dialog) => {
    lastDialog = dialog.message();
    await dialog.accept();
  });

  // --- Step 1: Open demoblaze, select product, Add to cart ---
  const price1 = await addProductByName(page, 'Samsung galaxy s6');
  expect(lastDialog).toMatch(/Product added/i);
  expect(price1).toBeGreaterThan(0);

  // --- Step 2: Navigate to Cart, product displayed ---
  await goToCart(page);
  let cart = await getCartRows(page);
  expect(cart.map((c) => c.title)).toContain('Samsung galaxy s6');

  // --- Step 3: Add two different products, both displayed with correct prices ---
  const price2 = await addProductByName(page, 'Nokia lumia 1520');
  await goToCart(page);
  cart = await getCartRows(page);
  expect(cart.length).toBe(2);
  expect(cart.map((c) => c.title).sort()).toEqual(['Nokia lumia 1520', 'Samsung galaxy s6'].sort());
  const cartPrices = cart.map((c) => c.price).sort((a, b) => a - b);
  expect(cartPrices).toEqual([price1, price2].sort((a, b) => a - b));

  // --- Step 4: Open cart, click delete, product removed ---
  const beforeDelete = (await getCartRows(page)).length;
  await page.getByRole('link', { name: 'Delete' }).first().click();
  await page.waitForTimeout(1000);
  const afterDelete = await getCartRows(page);
  expect(afterDelete.length).toBe(beforeDelete - 1);

  // --- Step 5: Add products with known prices, Total = sum ---
  await clearCart(page);
  const pA = await addProductByName(page, 'Samsung galaxy s6');
  const pB = await addProductByName(page, 'Nokia lumia 1520');
  await goToCart(page);
  cart = await getCartRows(page);
  expect(cart.length).toBe(2);
  const totalText = (await page.locator('#totalp').innerText()).trim();
  const total = parseInt(totalText.replace(/[^0-9]/g, ''), 10);
  expect(total).toBe(pA + pB);

  // --- Step 6: Add product, browse other pages, product remains in cart ---
  await clearCart(page);
  await addProductByName(page, 'Samsung galaxy s6');
  await page.goto(DEMOBLAZE);
  await page.getByRole('link', { name: 'Laptops', exact: true }).click();
  await page.waitForTimeout(1000);
  await page.getByRole('link', { name: 'Phones', exact: true }).click();
  await page.waitForTimeout(1000);
  await page.getByRole('link', { name: 'Home', exact: true }).click();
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
  await page.waitForTimeout(1000);
  await goToCart(page);
  await expect(page.locator('#tbodyid tr')).toHaveCount(0);

  // --- Step 11: Close browser ---
  // Playwright closes the browser automatically at end of test = Step 11 passed.
});
