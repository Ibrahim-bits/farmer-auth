import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { NormalizedPhoneNumber } from '@/services/auth/phone';

export type OcrResult = {
  fullName: string;
  fatherName: string;
  cnicNumber: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  dateOfIssue?: string;
  dateOfExpiry?: string;
};

type RegistrationContextValue = {
  phone?: NormalizedPhoneNumber;
  sellerPhotoPath?: string;
  cnicFrontPath?: string;
  cnicBackPath?: string;
  devRegistrationId?: string;
  phoneVerified: boolean;
  sellerPhotoConfirmed: boolean;
  idFrontConfirmed: boolean;
  idBackConfirmed: boolean;
  ocrData?: OcrResult;
  infoConfirmed: boolean;
  passwordCreated: boolean;
  setPhone: (phone: NormalizedPhoneNumber) => void;
  markPhoneVerified: () => void;
  markSellerPhotoConfirmed: () => void;
  setSellerPhotoPath: (path: string) => void;
  markIdFrontConfirmed: () => void;
  setCnicFrontPath: (path: string) => void;
  markIdBackConfirmed: () => void;
  setCnicBackPath: (path: string) => void;
  setDevRegistrationId: (id: string) => void;
  setOcrData: (data: OcrResult) => void;
  confirmInfo: () => void;
  markPasswordCreated: () => void;
  reset: () => void;
};

const RegistrationContext = createContext<RegistrationContextValue | null>(null);

const initialState = {
  phoneVerified: false,
  sellerPhotoConfirmed: false,
  idFrontConfirmed: false,
  idBackConfirmed: false,
  infoConfirmed: false,
  passwordCreated: false,
};

export function RegistrationProvider({ children }: { children: ReactNode }) {
  const [phone, setPhone] = useState<NormalizedPhoneNumber>();
  const [sellerPhotoPath, setSellerPhotoPath] = useState<string>();
  const [cnicFrontPath, setCnicFrontPath] = useState<string>();
  const [cnicBackPath, setCnicBackPath] = useState<string>();
  const [devRegistrationId, setDevRegistrationId] = useState<string>();
  const [state, setState] = useState(initialState);
  const [ocrData, setOcrData] = useState<OcrResult>();

  const value = useMemo<RegistrationContextValue>(() => ({
    phone,
    sellerPhotoPath,
    cnicFrontPath,
    cnicBackPath,
    devRegistrationId,
    ...state,
    ocrData,
    setPhone: (nextPhone) => setPhone(nextPhone),
    markPhoneVerified: () => setState((current) => ({ ...current, phoneVerified: true })),
    markSellerPhotoConfirmed: () => setState((current) => ({ ...current, sellerPhotoConfirmed: true })),
    setSellerPhotoPath: (path) => setSellerPhotoPath(path),
    markIdFrontConfirmed: () => setState((current) => ({ ...current, idFrontConfirmed: true })),
    setCnicFrontPath: (path) => setCnicFrontPath(path),
    markIdBackConfirmed: () => setState((current) => ({ ...current, idBackConfirmed: true })),
    setCnicBackPath: (path) => setCnicBackPath(path),
    setDevRegistrationId: (id) => { setDevRegistrationId(id); if (__DEV__) (globalThis as { __DEV_REGISTRATION_ID?: string }).__DEV_REGISTRATION_ID = id; },
    setOcrData: (data) => setOcrData(data),
    confirmInfo: () => setState((current) => ({ ...current, infoConfirmed: true })),
    markPasswordCreated: () => setState((current) => ({ ...current, passwordCreated: true })),
    reset: () => { setPhone(undefined); setSellerPhotoPath(undefined); setCnicFrontPath(undefined); setCnicBackPath(undefined); setDevRegistrationId(undefined); setOcrData(undefined); setState(initialState); },
  }), [cnicBackPath, cnicFrontPath, devRegistrationId, ocrData, phone, sellerPhotoPath, state]);

  return <RegistrationContext.Provider value={value}>{children}</RegistrationContext.Provider>;
}

export function useRegistration() {
  const context = useContext(RegistrationContext);
  if (!context) throw new Error('useRegistration must be used inside RegistrationProvider');
  return context;
}
