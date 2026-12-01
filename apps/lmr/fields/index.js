'use strict';

const dateComponent = require('hof').components.date;
const countries = require('hof').utils.countries();
const { englandPostcodeValidator } = require('../../../lib/utilities');

module.exports = {
  'move-date': dateComponent('move-date', {
    isPageHeading: false,
    validate: ['required', 'notUrl', 'date', 'before', { type: 'after', arguments: '2014-11-30' }]
  }),
  'tenant-full-name': {
    validate: ['required', 'notUrl', { type: 'maxlength', arguments: [1000] }],
    className: ['govuk-input']
  },
  'tenant-dob': dateComponent('tenant-dob', {
    isPageHeading: false,
    validate: ['required', 'notUrl', 'date', 'over18']
  }),
  'tenant-nationality': {
    mixin: 'select',
    className: ['typeahead'],
    validate: ['notUrl'],
    options: [{
      value: '',
      label: 'fields.tenant-nationality.options.null'
    }].concat(countries)
  },
  'address-line-1': {
    mixin: 'input-text',
    validate: ['required', 'notUrl', { type: 'maxlength', arguments: [250] }]
  },
  'address-line-2': {
    mixin: 'input-text',
    validate: ['notUrl', { type: 'maxlength', arguments: [250] }]
  },
  'town-or-city': {
    mixin: 'input-text',
    validate: ['required', 'notUrl', { type: 'maxlength', arguments: [250] }]
  },
  county: {
    mixin: 'input-text',
    validate: ['notUrl', { type: 'maxlength', arguments: [250] }]
  },
  postcode: {
    mixin: 'input-text',
    validate: ['required', 'notUrl', englandPostcodeValidator],
    formatter: ['ukPostcode'],
    className: ['govuk-input', 'govuk-input--width-10']
  },
  'landlord-full-name': {
    mixin: 'input-text',
    validate: ['required', 'notUrl', { type: 'maxlength', arguments: [1000] }]
  },
  'company-name': {
    mixin: 'input-text',
    validate: ['notUrl', { type: 'maxlength', arguments: [200] }]
  },
  'landlord-email': {
    mixin: 'input-text',
    validate: ['required', 'email', { type: 'maxlength', arguments: [254] }]
  },
  'landlord-phone': {
    mixin: 'input-text',
    validate: ['internationalPhoneNumber', 'notUrl', {type: 'maxlength', arguments: [16]}]
  },
  'privacy-check': {
    mixin: 'checkbox',
    validate: ['required']
  }
};
