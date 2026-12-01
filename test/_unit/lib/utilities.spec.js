'use strict';

/* eslint no-process-env: 0 */

const assert = require('node:assert/strict');
const originalNotifyStub = process.env.NOTIFY_STUB;
process.env.NOTIFY_STUB = 'true';
const { englandPostcodeValidator, secondsBetween, capitalize } = require('../../../lib/utilities');
if (originalNotifyStub === undefined) {
  delete process.env.NOTIFY_STUB;
} else {
  process.env.NOTIFY_STUB = originalNotifyStub;
}
const fields = require('../../../apps/lmr/fields');

describe('secondsBetween', () => {
  const start = new Date('2024-01-01T00:00:00.000Z');
  const end = new Date('2024-01-01T00:00:01.500Z');

  it('returns elapsed seconds including fractions', () => {
    assert.equal(secondsBetween(start, end), 1.5);
  });

  it('returns a positive duration when dates are reversed', () => {
    assert.equal(secondsBetween(end, start), 1.5);
  });

  it('returns zero for the same time', () => {
    assert.equal(secondsBetween(start, start), 0);
  });

  it('accepts a numeric start timestamp and a Date end', () => {
    assert.equal(secondsBetween(start.getTime(), end), 1.5);
  });
});

describe('capitalize', () => {
  it('uppercases the first character and preserves the rest', () => {
    assert.equal(capitalize('hELLO world'), 'HELLO world');
  });

  it('leaves an already capitalized string unchanged', () => {
    assert.equal(capitalize('Hello'), 'Hello');
  });

  it('returns an empty string unchanged', () => {
    assert.equal(capitalize(''), '');
  });
});

describe('England postcode validator', () => {
  it('accepts valid English postcodes', () => {
    assert.equal(englandPostcodeValidator('SW1A 1AA'), true);
    assert.equal(englandPostcodeValidator('M1 1AE'), true);
  });

  it('accepts valid postcodes in cross-border areas', () => {
    for (const postcode of ['DG1 1AA', 'HR1 2AA', 'LD1 5AA', 'LL11 2AB', 'NP20 1AA', 'SY1 1AA']) {
      assert.equal(englandPostcodeValidator(postcode), true, postcode);
    }
  });

  it('rejects postcodes outside England', () => {
    assert.equal(englandPostcodeValidator('EH1 1AA'), false);
    assert.equal(englandPostcodeValidator('CF10 1AA'), false);
  });

  it('rejects malformed postcodes', () => {
    assert.equal(englandPostcodeValidator('12345'), false);
  });

  it('is included in the postcode field validation rules', () => {
    assert.ok(fields.postcode.validate.includes(englandPostcodeValidator));
  });
});
