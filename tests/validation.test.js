import assert from 'node:assert/strict';
import test from 'node:test';
import { ValidationError, validateCar, validateCredentials, validateExpense, validateTask } from '../server/validation.js';

test('задача не проходит без срока', () => {
  assert.throws(() => validateTask({ title: 'Замена масла', dueMileage: '', dueDate: '' }), ValidationError);
});

test('границы дат и денежных сумм', () => {
  for (const date of ['2026-02-29', '2026-02-31', '2026-13-01']) {
    assert.throws(() => validateTask({ title: 'ТО', dueDate: date }), ValidationError);
  }
  assert.equal(validateTask({ title: 'ТО', dueDate: '2024-02-29' }).dueDate, '2024-02-29');
  for (const amount of ['0.001', '1.999', '1e3', '-1', 'Infinity']) {
    assert.throws(() => validateExpense({ title: 'ТО', amount, date: '2026-01-01' }), ValidationError);
  }
  assert.equal(validateExpense({ title: 'ТО', amount: '0.01', date: '2026-01-01' }).amount, '0.01');
});

test('bcrypt не принимает пароли длиннее 72 байт', () => {
  assert.doesNotThrow(() => validateCredentials({ email: 'a@example.test', password: 'я'.repeat(36) }, { registration: true }));
  assert.throws(() => validateCredentials({ email: 'a@example.test', password: 'я'.repeat(37) }, { registration: true }), ValidationError);
  assert.doesNotThrow(() => validateCredentials({ email: 'a@example.test', password: 'я'.repeat(37) }));
});

test('расход не проходит с нулевой суммой', () => {
  assert.throws(() => validateExpense({ title: 'Масло', amount: '0', date: '2026-11-22' }), ValidationError);
});

test('паспорт автомобиля нормализуется перед записью', () => {
  assert.deepEqual(validateCar({
    make: ' Lada ', model: ' Vesta ', year: '2020', mileage: '85000', modification: '', region: 'Москва'
  }), { make: 'Lada', model: 'Vesta', year: 2020, mileage: 85000, modification: '', region: 'Москва' });
});
