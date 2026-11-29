const { httpError } = require('./httpError');

function normalizeEmail(value) {
  if (typeof value !== 'string') {
    throw httpError(400, 'invalid_email', 'Enter an email address.');
  }
  const email = value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw httpError(400, 'invalid_email', 'Enter a valid email address.');
  }
  return email;
}

function normalizePhone(value) {
  if (typeof value !== 'string') {
    throw httpError(400, 'invalid_phone', 'Enter a phone number.');
  }
  let phone = value.trim().replace(/[\s()-]/g, '');
  if (phone.startsWith('00')) {
    phone = `+${phone.slice(2)}`;
  }
  if (/^[0-9]{10}$/.test(phone)) {
    phone = `+91${phone}`;
  } else if (/^91[0-9]{10}$/.test(phone)) {
    phone = `+${phone}`;
  }
  if (!/^\+[0-9]{8,15}$/.test(phone)) {
    throw httpError(400, 'invalid_phone', 'Enter a valid phone number.');
  }
  return phone;
}

function assertPassword(value) {
  if (typeof value !== 'string' || value.length < 8) {
    throw httpError(400, 'weak_password', 'Use a password of at least 8 characters.');
  }
  return value;
}

function assertName(value, label) {
  if (typeof value !== 'string' || value.trim().length < 2) {
    throw httpError(400, 'invalid_name', `${label} must be at least 2 characters.`);
  }
  return value.trim();
}

function loginLookup(identifier) {
  if (typeof identifier !== 'string' || identifier.trim() === '') {
    throw httpError(400, 'invalid_identifier', 'Enter your email or phone number.');
  }
  const value = identifier.trim();
  if (value.includes('@')) {
    return { email: normalizeEmail(value) };
  }
  return { phone: normalizePhone(value) };
}

module.exports = {
  normalizeEmail,
  normalizePhone,
  assertPassword,
  assertName,
  loginLookup,
};
