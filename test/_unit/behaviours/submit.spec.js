'use strict';

/* eslint no-process-env: 0 */

const assert = require('node:assert/strict');
const sinon = require('sinon');
const originalNotifyStub = process.env.NOTIFY_STUB;
process.env.NOTIFY_STUB = 'true';
const CreateAndSendPDF = require('../../../apps/lmr/behaviours/create-and-send-pdf');
const submit = require('../../../apps/lmr/behaviours/submit');
if (originalNotifyStub === undefined) {
  delete process.env.NOTIFY_STUB;
} else {
  process.env.NOTIFY_STUB = originalNotifyStub;
}

describe('Submit behaviour', () => {
  afterEach(() => sinon.restore());

  it('sends a sorted PDF with a receipt before completing submission', async () => {
    const send = sinon.stub(CreateAndSendPDF.prototype, 'send').resolves();
    const locals = sinon.stub().returns({ rows: [] });
    const successHandler = sinon.stub().returns('complete');
    class SuperClass {
      locals(...args) {
        return locals(...args);
      }

      successHandler(...args) {
        return successHandler(...args);
      }
    }

    const req = {};
    const res = {};
    const next = sinon.stub();
    const behaviour = new (submit(SuperClass))();

    const result = await behaviour.successHandler(req, res, next);

    assert.equal(result, 'complete');
    sinon.assert.calledOnceWithExactly(locals, req, res);
    sinon.assert.calledOnce(send);
    assert.deepEqual(send.firstCall.args, [req, res, { rows: [] }]);
    sinon.assert.calledOnceWithExactly(successHandler, req, res, next);
    sinon.assert.notCalled(next);
  });

  it('passes PDF errors to next and does not complete submission', async () => {
    const error = new Error('PDF generation failed');
    sinon.stub(CreateAndSendPDF.prototype, 'send').rejects(error);
    const successHandler = sinon.stub();
    class SuperClass {
      locals() {
        return {};
      }

      successHandler(...args) {
        return successHandler(...args);
      }
    }

    const next = sinon.stub();
    await new (submit(SuperClass))().successHandler({}, {}, next);

    sinon.assert.calledOnceWithExactly(next, error);
    sinon.assert.notCalled(successHandler);
  });
});
