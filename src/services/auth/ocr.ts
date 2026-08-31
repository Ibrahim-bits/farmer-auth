import type { OcrResult } from '@/state/registration-context';

export type OcrFieldStatus = 'extracted' | 'missing' | 'uncertain' | 'invalid';
export type OcrField = { value: string | null; status: OcrFieldStatus; confidence: number | null };
export type OcrCandidate = {
  full_name: OcrField; father_or_husband_name: OcrField; cnic_number: OcrField;
  date_of_birth: OcrField; gender: OcrField; address: OcrField;
  date_of_issue: OcrField; date_of_expiry: OcrField;
  requires_confirmation: true; identity_verified: false;
};
export interface CnicOcrGateway {
  extractCnicData(frontImageReference: string, backImageReference: string): Promise<OcrCandidate>;
}
export const candidateToOcrResult = (candidate: OcrCandidate): OcrResult => ({
  fullName: candidate.full_name.value ?? '', fatherName: candidate.father_or_husband_name.value ?? '',
  cnicNumber: candidate.cnic_number.value ?? '', dateOfBirth: candidate.date_of_birth.value ?? '',
  gender: candidate.gender.value ?? '', address: candidate.address.value ?? '',
  dateOfIssue: candidate.date_of_issue.value ?? '', dateOfExpiry: candidate.date_of_expiry.value ?? '',
});
export const developmentOcrResult: OcrResult = {
  fullName: 'محمد علی', fatherName: 'احمد علی', cnicNumber: '35202-1234567-1',
  dateOfBirth: '01-01-1985', gender: 'مرد', address: 'ترقیاتی نمونہ', dateOfIssue: '', dateOfExpiry: '',
};
