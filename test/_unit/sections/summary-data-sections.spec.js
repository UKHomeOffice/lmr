'use strict';

const assert = require('node:assert/strict');
const sections = require('../../../apps/lmr/sections/summary-data-sections');
const pages = require('../../../apps/lmr/translations/src/en/pages.json');

const findStep = (sectionName, field) =>
  sections[sectionName].steps.find(step => step.field === field);

describe('Summary data sections', () => {
  it('has a translated heading for each summary section', () => {
    assert.deepEqual(
      Object.keys(sections).sort(),
      Object.keys(pages.confirm.sections).sort()
    );
  });

  it('maps tenant fields to their summary pages', () => {
    assert.deepEqual(sections['tenants-information'].steps.map(({ step, field }) => [step, field]), [
      ['/tenancy-start', 'move-date'],
      ['/tenant-details', 'tenant-full-name'],
      ['/tenant-details', 'tenant-dob'],
      ['/tenant-details', 'tenant-nationality'],
      ['/property-address', 'address-line-1'],
      ['/property-address', 'address-line-2'],
      ['/property-address', 'town-or-city'],
      ['/property-address', 'county'],
      ['/property-address', 'postcode']
    ]);
  });

  it('maps landlord fields to the landlord details page', () => {
    assert.deepEqual(
      sections['landlord-information'].steps.map(({ step, field }) => [step, field]),
      [
        ['/landlord-details', 'landlord-full-name'],
        ['/landlord-details', 'company-name'],
        ['/landlord-details', 'landlord-email'],
        ['/landlord-details', 'landlord-phone']
      ]
    );
  });

  it('formats move-in and birth dates while preserving empty values', () => {
    const formatDate = findStep('tenants-information', 'move-date').parse;
    const formatDateOfBirth = findStep('tenants-information', 'tenant-dob').parse;

    assert.equal(formatDate('2020-02-03'), '03 February 2020');
    assert.equal(formatDateOfBirth('1990-12-25'), '25 December 1990');
    assert.equal(formatDate(''), '');
    assert.equal(formatDateOfBirth(undefined), undefined);
  });

  [
    ['tenants-information', 'tenant-nationality'],
    ['tenants-information', 'address-line-2'],
    ['tenants-information', 'county'],
    ['landlord-information', 'company-name'],
    ['landlord-information', 'landlord-phone']
  ].forEach(([sectionName, field]) => {
    it(`preserves an empty ${field} as a single space`, () => {
      const step = findStep(sectionName, field);
      const req = { sessionModel: { get: () => '' } };

      assert.equal(step.parse('ignored', req), ' ');
      assert.equal(step.parse('Provided value', {
        sessionModel: { get: () => 'Provided value' }
      }), 'Provided value');
    });
  });
});
