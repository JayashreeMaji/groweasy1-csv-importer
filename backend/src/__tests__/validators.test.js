const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeRecord } = require('../utils/validators');

test('keeps a valid record with allowed enums untouched', () => {
  const { record, skipped } = normalizeRecord({
    created_at: '2026-05-13 14:20:48',
    name: 'John Doe',
    email: 'john@example.com',
    mobile_without_country_code: '9876543210',
    crm_status: 'GOOD_LEAD_FOLLOW_UP',
    data_source: 'meridian_tower',
  });
  assert.equal(skipped, false);
  assert.equal(record.crm_status, 'GOOD_LEAD_FOLLOW_UP');
  assert.equal(record.data_source, 'meridian_tower');
});

test('blanks out an invalid crm_status instead of rejecting the record', () => {
  const { record, skipped } = normalizeRecord({
    email: 'a@b.com',
    crm_status: 'INTERESTED', // not in the allowed list
  });
  assert.equal(skipped, false);
  assert.equal(record.crm_status, '');
});

test('blanks out a created_at that new Date() cannot parse', () => {
  const { record } = normalizeRecord({
    email: 'a@b.com',
    created_at: 'not-a-date',
  });
  assert.equal(record.created_at, '');
});

test('skips a record with neither email nor mobile', () => {
  const { skipped, reason } = normalizeRecord({ name: 'No Contact Info' });
  assert.equal(skipped, true);
  assert.ok(reason.length > 0);
});

test('does not skip a record that only has a mobile number', () => {
  const { skipped } = normalizeRecord({ mobile_without_country_code: '9998887776' });
  assert.equal(skipped, false);
});

test('escapes raw newlines in free-text fields', () => {
  const { record } = normalizeRecord({
    email: 'a@b.com',
    crm_note: 'Line one\nLine two',
  });
  assert.equal(record.crm_note, 'Line one\\nLine two');
});
