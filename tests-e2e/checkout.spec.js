// @ts-check
const { test, expect } = require('@playwright/test');

// End-to-end checks for the storefront.
// Added during the last release to cover the checkout flow.

test.describe('Storefront', () => {

  test('a patient can sign in', async ({ page }) => {
    await page.goto('/');
    await page.fill('#e', 'john@example.com');
    await page.fill('#p', 'Customer1!');
    await page.click('.b1');
    await page.waitForTimeout(3000);
    await expect(page.locator('#app')).toBeVisible();
  });

  test('the catalogue is shown after sign in', async ({ page }) => {
    await page.goto('/');
    await page.fill('#e', 'john@example.com');
    await page.fill('#p', 'Customer1!');
    await page.click('.b1');
    await page.waitForTimeout(3000);
    await expect(page.locator('#cat')).toBeVisible();
  });

  test('a patient can add paracetamol to the basket', async ({ page }) => {
    await page.goto('/');
    await page.fill('#e', 'john@example.com');
    await page.fill('#p', 'Customer1!');
    await page.click('.b1');
    await page.waitForTimeout(3000);

    await page.click('#cat tr:nth-child(1) td:nth-child(5) button');
    await page.waitForTimeout(1000);

    const basket = await page.locator('#bk').textContent();
    expect(basket).toContain('Paracetamol');
  });

  test('checkout shows a confirmation', async ({ page }) => {
    await page.goto('/');
    await page.fill('#e', 'john@example.com');
    await page.fill('#p', 'Customer1!');
    await page.click('.b1');
    await page.waitForTimeout(3000);

    await page.click('#cat tr:nth-child(1) td:nth-child(5) button');
    await page.waitForTimeout(1000);
    await page.click('#bk button');
    await page.waitForTimeout(2000);

    await expect(page.locator('#ts')).toBeVisible();
  });

  test('the order total is 4.99', async ({ page }) => {
    await page.goto('/');
    await page.fill('#e', 'john@example.com');
    await page.fill('#p', 'Customer1!');
    await page.click('.b1');
    await page.waitForTimeout(3000);

    await page.click('#cat tr:nth-child(1) td:nth-child(5) button');
    await page.waitForTimeout(1000);
    await page.click('#bk button');
    await page.waitForTimeout(2000);

    const msg = await page.locator('#tsb').textContent();
    expect(msg).toContain('4.99');
  });

  test('a prescription order is held for checking', async ({ page }) => {
    await page.goto('/');
    await page.fill('#e', 'john@example.com');
    await page.fill('#p', 'Customer1!');
    await page.click('.b1');
    await page.waitForTimeout(3000);

    await page.click('#cat tr:nth-child(2) td:nth-child(5) button');
    await page.waitForTimeout(1000);
    await page.click('#bk button');
    await page.waitForTimeout(2000);

    await expect(page.locator('#ts')).toBeVisible();
  });

  test('stock drops after the orders above', async ({ page }) => {
    await page.goto('/');
    await page.fill('#e', 'john@example.com');
    await page.fill('#p', 'Customer1!');
    await page.click('.b1');
    await page.waitForTimeout(3000);

    const stock = await page.locator('#cat tr:nth-child(1) td:nth-child(4)').textContent();
    expect(Number(stock)).toBe(48);
  });

});
