'use strict';

/* eslint no-process-env: 0 */

const assert = require('node:assert/strict');
const sinon = require('sinon');
const originalNotifyStub = process.env.NOTIFY_STUB;
process.env.NOTIFY_STUB = 'true';
const config = require('../../../config');
const utilities = require('../../../lib/utilities');
const CreateAndSendPDF = require('../../../apps/lmr/behaviours/create-and-send-pdf');
if (originalNotifyStub === undefined) {
  delete process.env.NOTIFY_STUB;
} else {
  process.env.NOTIFY_STUB = originalNotifyStub;
}

const sessionValues = {
  'landlord-email': 'landlord@example.com',
  'tenant-full-name': 'Tenant Name',
  'reference-number': 'reference-123',
  'company-name': '',
  'move-date': '01 January 2020',
  'tenant-dob': '01 January 1990',
  'tenant-nationality': 'British',
  'address-line-1': '1 Example Street',
  'address-line-2': '',
  county: '',
  'town-or-city': 'London',
  postcode: 'SW1A 1AA',
  'landlord-full-name': 'Landlord Name',
  'landlord-phone': '',
  'session.started.timestamp': '0'
};

const createRequest = () => ({
  sessionModel: {
    get: key => sessionValues[key],
    toJSON: () => ({ ...sessionValues }),
    set: sinon.stub()
  },
  log: sinon.stub()
});

describe('Create and send PDF', () => {
  afterEach(() => sinon.restore());

  it('reads the stylesheet and embeds the Home Office logo as a data URL', async () => {
    const pdf = new CreateAndSendPDF({});

    const [css, logo] = await Promise.all([pdf.readCss(), pdf.readHOLogo()]);

    assert.ok(Buffer.isBuffer(css));
    assert.ok(css.length > 0);
    assert.match(logo, /^data:image\/png;base64,/);
    assert.ok(Buffer.from(logo.split(',')[1], 'base64').length > 0);
  });

  it('renders the PDF with sorted rows and session metadata', async () => {
    const pdf = new CreateAndSendPDF({ sortSections: true });
    sinon.stub(pdf, 'readCss').resolves(Buffer.from('css content'));
    sinon.stub(pdf, 'readHOLogo').resolves('logo data');

    const locals = {
      rows: [
        { section: 'Landlord\'s or agent\'s information', field: 'landlord' },
        { section: 'Tenant\'s information', field: 'tenant' }
      ]
    };
    const req = createRequest();
    const res = {
      locals: { htmlLang: 'cy' },
      render: sinon.stub().callsFake((template, renderedLocals, callback) => {
        assert.equal(template, 'pdf.html');
        callback(null, '<html>document</html>');
      })
    };

    const html = await pdf.renderHTML(req, res, locals);

    assert.equal(html, '<html>document</html>');
    assert.equal(locals.title, 'Landlords make a report');
    assert.equal(locals.htmlLang, 'cy');
    assert.deepEqual(locals.values, sessionValues);
    assert.match(locals.referenceNumber, /^[\da-f-]{36}$/i);
    assert.deepEqual(req.sessionModel.set.firstCall.args, ['reference-number', locals.referenceNumber]);
    assert.equal(locals.css.toString(), 'css content');
    assert.equal(locals['ho-logo'], 'logo data');
    assert.deepEqual(locals.rows.map(row => row.field), ['tenant', 'landlord']);
    sinon.assert.calledOnce(res.render);
  });

  it('defaults the HTML language to English and does not sort when disabled', async () => {
    const pdf = new CreateAndSendPDF({ sortSections: false });
    sinon.stub(pdf, 'readCss').resolves(Buffer.from('css'));
    sinon.stub(pdf, 'readHOLogo').resolves('logo');

    const locals = { rows: [{ section: 'later' }, { section: 'earlier' }] };
    const res = {
      locals: {},
      render: (template, renderedLocals, callback) => callback(null, 'html')
    };

    await pdf.renderHTML(createRequest(), res, locals);

    assert.equal(locals.htmlLang, 'en');
    assert.deepEqual(locals.rows.map(row => row.section), ['later', 'earlier']);
  });

  it('rejects when template rendering fails', async () => {
    const pdf = new CreateAndSendPDF({});
    sinon.stub(pdf, 'readCss').resolves(Buffer.from('css'));
    sinon.stub(pdf, 'readHOLogo').resolves('logo');
    const renderError = new Error('Template failed');

    await assert.rejects(pdf.renderHTML(createRequest(), {
      locals: {},
      render: (template, locals, callback) => callback(renderError)
    }, {}), renderError);
  });

  it('sends the landlord attachment with the expected personalisations', async () => {
    const sendEmail = sinon.stub(utilities.NotifyClient.prototype, 'sendEmail').resolves();
    const prepareUpload = sinon.stub(utilities.NotifyClient.prototype, 'prepareUpload')
      .returns('prepared attachment');
    const pdf = new CreateAndSendPDF({ notifyPersonalisations: { source: 'lmr' } });
    const req = createRequest();

    await pdf.sendLandlordEmailWithAttachment(req, Buffer.from('pdf'));

    sinon.assert.calledOnceWithExactly(sendEmail,
      config.govukNotify.submissionTemplateId,
      sessionValues['landlord-email'],
      {
        personalisation: {
          source: 'lmr',
          link_to_file: 'prepared attachment',
          full_name: sessionValues['tenant-full-name'],
          ref_number: sessionValues['reference-number'],
          has_company_name: 'no',
          company_name: '',
          tenancy_start_date: sessionValues['move-date'],
          date_of_birth: sessionValues['tenant-dob'],
          nationality: sessionValues['tenant-nationality'],
          address_1: sessionValues['address-line-1'],
          has_address_2: 'no',
          address_2: '',
          has_county: 'no',
          county: '',
          town: sessionValues['town-or-city'],
          postcode: sessionValues.postcode,
          landlord_name: sessionValues['landlord-full-name'],
          email: sessionValues['landlord-email'],
          has_phone: 'no',
          phone: ''
        }
      }
    );
    sinon.assert.calledOnceWithExactly(prepareUpload, Buffer.from('pdf'), {
      confirmEmailBeforeDownload: false
    });
    sinon.assert.calledWith(req.log, 'info', 'lmr.submit_form.create_email_with_file_notify.successful');
  });

  it('sends the caseworker attachment to the configured caseworker', async () => {
    const sendEmail = sinon.stub(utilities.NotifyClient.prototype, 'sendEmail').resolves();
    sinon.stub(utilities.NotifyClient.prototype, 'prepareUpload').returns('prepared attachment');
    const pdf = new CreateAndSendPDF({ notifyPersonalisations: {} });

    await pdf.sendCaseworkerEmailWithAttachment(createRequest(), Buffer.from('pdf'));

    sinon.assert.calledOnce(sendEmail);
    assert.equal(sendEmail.firstCall.args[0], config.govukNotify.caseworkerSubmissionTemplateId);
    assert.equal(sendEmail.firstCall.args[1], config.govukNotify.caseworkerEmail);
    assert.equal(sendEmail.firstCall.args[2].personalisation.landlord_name,
      sessionValues['landlord-full-name']);
  });

  for (const method of ['sendLandlordEmailWithAttachment', 'sendCaseworkerEmailWithAttachment']) {
    it(`preserves configured personalisations and overrides conflicts in ${method}`, async () => {
      const sendEmail = sinon.stub(utilities.NotifyClient.prototype, 'sendEmail').resolves();
      sinon.stub(utilities.NotifyClient.prototype, 'prepareUpload').returns('prepared attachment');
      const personalisations = { source: 'lmr', full_name: 'override' };
      const pdf = new CreateAndSendPDF({ notifyPersonalisations: personalisations });

      await pdf[method](createRequest(), Buffer.from('pdf'));

      const sent = sendEmail.firstCall.args[2].personalisation;
      assert.equal(sent.source, 'lmr');
      assert.equal(sent.full_name, sessionValues['tenant-full-name']);
      assert.deepEqual(personalisations, { source: 'lmr', full_name: 'override' });
    });
  }

  it('logs and rethrows Notify errors using the provider error message', async () => {
    const error = { response: { data: { errors: ['Rejected'] } } };
    sinon.stub(utilities.NotifyClient.prototype, 'sendEmail').rejects(error);
    sinon.stub(utilities.NotifyClient.prototype, 'prepareUpload').returns('prepared attachment');
    const pdf = new CreateAndSendPDF({ notifyPersonalisations: {} });
    const req = createRequest();

    await assert.rejects(pdf.sendLandlordEmailWithAttachment(req, Buffer.from('pdf')), /Rejected/);
    sinon.assert.calledWith(req.log,
      'error',
      'lmr.submit_form.create_email_with_file_notify.error',
      'Rejected'
    );
  });

  it('sorts rows in translation section order', () => {
    const pdf = new CreateAndSendPDF({});
    const locals = {
      rows: [
        { section: 'Landlord\'s or agent\'s information' },
        { section: 'Tenant\'s information' }
      ]
    };

    assert.equal(pdf.sortSections(locals), locals);
    assert.deepEqual(locals.rows.map(row => row.section), [
      'Tenant\'s information',
      'Landlord\'s or agent\'s information'
    ]);
  });

  it('logs and propagates errors from the send pipeline', async () => {
    const pdf = new CreateAndSendPDF({});
    const error = new Error('Rendering failed');
    sinon.stub(pdf, 'renderHTML').rejects(error);
    const req = createRequest();

    await assert.rejects(pdf.send(req, {}, {}), error);
    sinon.assert.calledWith(req.log, 'error', JSON.stringify(error));
  });
});
