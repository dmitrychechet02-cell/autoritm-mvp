import { test, expect } from '@playwright/test';

const password = 'safe-test-password';

async function register(page) {
  const email = `e2e-${Date.now()}-${Math.random().toString(16).slice(2)}@example.test`;
  await page.goto('/');
  await expect(page.locator('#control')).toBeHidden();
  await expect(page.locator('#workspace')).toBeHidden();
  await expect(page.locator('#logout')).toBeHidden();
  await page.locator('#auth-email').fill(email);
  await page.locator('#auth-password').fill(password);
  await page.getByRole('button', { name: 'Создать аккаунт' }).click();
  await expect(page.locator('#app-status')).toContainText('Аккаунт создан');
  return email;
}

test('регистрация, сохранение автомобиля, выход и повторный вход', async ({ page }) => {
  const email = await register(page);
  await page.locator('#car-make').fill('Lada');
  await page.locator('#car-model').fill('Vesta');
  await page.locator('#car-year').fill('2020');
  await page.locator('#car-mileage').fill('85000');
  await page.getByRole('button', { name: 'Сохранить автомобиль' }).click();
  await expect(page.locator('#vehicle-summary')).toContainText('Lada Vesta');
  await page.getByRole('button', { name: 'Выйти' }).click();
  await expect(page.locator('#control')).toBeHidden();
  await page.locator('#auth-email').fill(email);
  await page.locator('#auth-password').fill(password);
  await page.getByRole('button', { name: 'Войти', exact: true }).click();
  await expect(page.locator('#vehicle-summary')).toContainText('Lada Vesta');
});

test('планирование и завершение работы добавляет расход', async ({ page }) => {
  await register(page);
  for (const [id, value] of Object.entries({ 'car-make': 'Lada', 'car-model': 'Vesta', 'car-year': '2020', 'car-mileage': '85000' })) await page.locator(`#${id}`).fill(value);
  await page.getByRole('button', { name: 'Сохранить автомобиль' }).click();
  await expect(page.locator('#vehicle-summary')).toBeVisible();
  await page.locator('#task-title').fill('Замена масла');
  await page.locator('#task-due-mileage').fill('90000');
  await page.getByRole('button', { name: 'Добавить в план', exact: true }).click();
  await expect(page.locator('#tasks')).toContainText('Замена масла');
  await page.locator('#tasks').getByRole('button', { name: 'Выполнить' }).click();
  await page.locator('#complete-amount').fill('8500');
  await page.locator('#complete-form').getByRole('button', { name: 'Завершить и сохранить' }).click();
  await expect(page.locator('#tasks')).not.toContainText('Замена масла');
  await expect(page.locator('#expenses')).toContainText('Замена масла');
  await expect(page.locator('#total')).toContainText('8 500');
});

test('неполный автомобиль не сохраняется', async ({ page }) => {
  await register(page);
  await page.getByRole('button', { name: 'Сохранить автомобиль' }).click();
  await expect(page.locator('#car-make-error')).toContainText('Укажите марку');
  await expect(page.locator('#vehicle-summary')).toBeHidden();
});
