/* eslint-disable no-console */

const config = require('../config');
const validators = require('hof/controller/validation/validators');

class NotifyMock {
  sendEmail() {
    return Promise.resolve();
  }

  sendSms() {
    return Promise.resolve();
  }

  prepareUpload() {}
}

const secondsBetween = (startDate, endDate) => {
  const dif = endDate - startDate;
  const secondsFromStartToEnd = dif / 1000;
  return Math.abs(secondsFromStartToEnd);
};

const capitalize = str => str.charAt(0).toUpperCase() + str.slice(1);

function englandPostcodeValidator(value) {
  const isValidPostcode = validators.postcode(value);
  // Includes Wales/England and Scotland/England cross-border postcode areas.
  // eslint-disable-next-line
  return isValidPostcode && validators.regex(value, /^(A[L]|B[ABDHLNRS]?|C[ABHMORTVW]|D[AEGHLNTY]|E[CNX]?|F[Y]|G[LU]|H[ADGPRUX]|I[GP]|K[T]|L[ADELNSU]?|M[EK]?|N[EGNPRW]?|O[LX]|P[ELOR]|R[GHM]|S[EGKLMNOPRSTWY]?|T[AFNQRSW]|UB|W[ACDFNRSV]?|YO)(\d[A-Za-z]?|\d{2})\s?([A-Za-z\d]{3})$/);
}

module.exports = {
  capitalize,
  secondsBetween,
  englandPostcodeValidator,
  NotifyClient: config.govukNotify.notifyApiKey === 'USE_MOCK' ?
    NotifyMock : require('notifications-node-client').NotifyClient
};
