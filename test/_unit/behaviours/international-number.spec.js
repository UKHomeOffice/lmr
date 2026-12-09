'use strict';

const assert = require('node:assert/strict');
const sinon = require('sinon');
const validators = require('hof').controller.validators;
const internationalNumber = require('../../../apps/lmr/behaviours/international-number');

describe('International number behaviour', () => {
  let validator;
  let validateField;
  let Behaviour;

  beforeEach(() => {
    validator = sinon.stub(validators, 'internationalPhoneNumber');
    class SuperClass {
      validateField(key, req) {
        return validateField(key, req);
      }
    }
    SuperClass.prototype.ValidationError = class ValidationError extends Error {
      constructor(field, details) {
        super(field);
        this.field = field;
        Object.assign(this, details);
      }
    };

    validateField = sinon.stub();
    Behaviour = internationalNumber(SuperClass);
  });

  afterEach(() => sinon.restore());

  it('returns a validation error when the number is invalid', () => {
    validator.returns(false);
    const behaviour = new Behaviour();
    const req = {
      sessionModel: { get: sinon.stub().withArgs('countryCode').returns('GB') },
      form: { values: { 'int-phone-number': 'not a number' } }
    };

    const result = behaviour.validateField('field', req);

    assert.equal(result.field, 'int-phone-number');
    assert.deepEqual({
      key: result.key,
      type: result.type,
      redirect: result.redirect
    }, {
      key: 'int-phone-number',
      type: 'internationalPhoneNumber',
      redirect: undefined
    });
    sinon.assert.calledOnceWithExactly(
      validator, 'not a number', 'GB'
    );
    sinon.assert.notCalled(validateField);
  });

  it('delegates field validation when the number is valid', () => {
    validator.returns(true);
    validateField.returns('validated');
    const behaviour = new Behaviour();
    const req = {
      sessionModel: { get: sinon.stub().withArgs('countryCode').returns('US') },
      form: { values: { 'int-phone-number': '+1 555 123 4567' } }
    };

    assert.equal(behaviour.validateField('phone', req), 'validated');
    sinon.assert.calledOnceWithExactly(
      validator, '+1 555 123 4567', 'US'
    );
    sinon.assert.calledOnceWithExactly(validateField, 'phone', req);
  });
});
