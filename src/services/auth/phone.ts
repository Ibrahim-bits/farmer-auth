export type NormalizedPhoneNumber = { display: string; e164: string };

const PAKISTANI_MOBILE_NUMBER = /^3\d{9}$/;

function normalizeDigits(value: string) {
  const urduDigits = '۰۱۲۳۴۵۶۷۸۹';
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  return value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const urduIndex = urduDigits.indexOf(digit);
    return String(urduIndex >= 0 ? urduIndex : arabicDigits.indexOf(digit));
  });
}

export function validatePakistaniMobileNumber(value: string): { valid: true; phone: NormalizedPhoneNumber } | { valid: false; error: string } {
  const digits = normalizeDigits(value).replace(/[^\d+]/g, '');
  const localNumber = digits.replace(/^\+?92/, '').replace(/^0/, '');
  if (!PAKISTANI_MOBILE_NUMBER.test(localNumber)) {
    return { valid: false, error: 'براہِ کرم درست پاکستانی موبائل نمبر درج کریں۔' };
  }
  return { valid: true, phone: { display: `0${localNumber}`, e164: `+92${localNumber}` } };
}
