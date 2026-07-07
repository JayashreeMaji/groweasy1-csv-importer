const test = require('node:test');
const assert = require('node:assert/strict');
const { parseCsv } = require('../services/csvParser.service');

test('parses arbitrary headers without assuming a fixed schema', () => {
  const csv = 'Full Name,Email Address,Phone\nJane Roe,jane@x.com,9990001111\n';
  const { headers, rows } = parseCsv(csv);
  assert.deepEqual(headers, ['Full Name', 'Email Address', 'Phone']);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]['Email Address'], 'jane@x.com');
});

test('skips fully blank rows', () => {
  const csv = 'name,email\nJohn,john@x.com\n,\n';
  const { rows } = parseCsv(csv);
  assert.equal(rows.length, 1);
});

test('throws a clear error when there are no data rows', () => {
  const csv = 'name,email\n';
  assert.throws(() => parseCsv(csv), /no data rows/);
});
