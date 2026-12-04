'use strict';

const assert = require('node:assert/strict');
const Module = require('node:module');
const sinon = require('sinon');

describe('Frontend initialisation', () => {
  const entrypoint = require.resolve('../../../assets/js');
  let originalDocument;
  let requireModule;
  let typeaheads;
  let enhanceSelectElement;
  let ready;
  let on;
  let loader;
  let submitButton;
  let initAll;

  beforeEach(() => {
    originalDocument = Object.getOwnPropertyDescriptor(global, 'document');
    global.document = {};
    typeaheads = [];
    enhanceSelectElement = sinon.stub();
    ready = sinon.stub();
    on = sinon.stub();
    loader = { addClass: sinon.stub() };
    submitButton = { addClass: sinon.stub() };
    initAll = sinon.stub();

    const $ = sinon.stub();
    $.withArgs('.typeahead').returns({
      each: callback => typeaheads.forEach(element => callback.call(element))
    });
    $.withArgs(global.document).returns({ ready });
    $.withArgs('.govuk-button').returns({ on });
    $.withArgs('#loader-container').returns(loader);
    $.withArgs('#report-submit').returns(submitButton);

    requireModule = sinon.stub(Module.prototype, 'require').callThrough();
    requireModule.withArgs('hof/frontend/themes/gov-uk/client-js').returns({});
    requireModule.withArgs('govuk-frontend').returns({ initAll });
    requireModule.withArgs('jquery').returns($);
    requireModule.withArgs('accessible-autocomplete').returns({ enhanceSelectElement });
    delete require.cache[entrypoint];
  });

  afterEach(() => {
    sinon.restore();
    delete require.cache[entrypoint];
    if (originalDocument) {
      Object.defineProperty(global, 'document', originalDocument);
    } else {
      delete global.document;
    }
  });

  it('enhances each typeahead select with an empty default value', () => {
    const firstSelect = {};
    const secondSelect = {};
    typeaheads.push(firstSelect, secondSelect);

    require(entrypoint);

    assert.deepEqual(enhanceSelectElement.args, [
      [{ defaultValue: '', selectElement: firstSelect }],
      [{ defaultValue: '', selectElement: secondSelect }]
    ]);
  });

  it('does not initialise autocomplete when there are no typeahead selects', () => {
    require(entrypoint);

    sinon.assert.notCalled(enhanceSelectElement);
  });

  it('waits for the document to be ready before registering a click handler', () => {
    require(entrypoint);

    sinon.assert.calledOnce(ready);
    sinon.assert.notCalled(on);

    ready.firstCall.args[0]();

    sinon.assert.calledOnce(on);
    assert.equal(on.firstCall.args[0], 'click');
    assert.equal(typeof on.firstCall.args[1], 'function');
    sinon.assert.notCalled(loader.addClass);
    sinon.assert.notCalled(submitButton.addClass);
  });

  it('shows the spinner and hides the submit button when a GOV.UK button is clicked', () => {
    require(entrypoint);
    ready.firstCall.args[0]();

    on.firstCall.args[1]();

    sinon.assert.calledOnceWithExactly(loader.addClass, 'spinner-loader');
    sinon.assert.calledOnceWithExactly(submitButton.addClass, 'visuallyhidden');
  });

  it('loads the HOF frontend theme and initialises GOV.UK components', () => {
    require(entrypoint);

    sinon.assert.calledWithExactly(requireModule, 'hof/frontend/themes/gov-uk/client-js');
    sinon.assert.calledOnceWithExactly(initAll);
  });
});
