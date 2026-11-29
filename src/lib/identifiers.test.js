const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeEmail, normalizePhone, loginLookup } = require('./identifiers');

test('email is trimmed and lowercased', () => {
  assert.equal(normalizeEmail('  Owner@Iron.test '), 'owner@iron.test');
});

test('phone keeps a leading plus and drops spaces', () => {
  assert.equal(normalizePhone('+91 98765 43210'), '+919876543210');
});

test('a 10-digit Indian number matches the +91 form used at signup', () => {
  assert.equal(normalizePhone('9876543210'), '+919876543210');
  assert.deepEqual(loginLookup('9876543210'), { phone: '+919876543210' });
  assert.deepEqual(loginLookup('Owner@Iron.test'), { email: 'owner@iron.test' });
});
