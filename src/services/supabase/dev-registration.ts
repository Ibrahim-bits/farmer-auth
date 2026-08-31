import { requireSupabase } from '@/lib/supabase/client';

export async function createDevRegistration(
  mobileE164: string,
) {
  const {
    data,
    error,
  } =
    await requireSupabase().functions.invoke(
      'dev-create-registration',
      {
        body: {
          mobileE164,
        },
      },
    );

  if (error) {
    throw new Error(
      error.message ||
        'ترقیاتی رجسٹریشن شروع نہیں ہو سکی۔',
    );
  }

  if (
    !data?.registrationId
  ) {
    throw new Error(
      'ترقیاتی رجسٹریشن نمبر حاصل نہیں ہو سکا۔',
    );
  }

  return data.registrationId as string;
}

export async function updateDevIdentityData(
  registrationId: string,
  data: {
    full_name: string;
    father_name?: string;
    cnic_number: string;
    date_of_birth?: string;
    issue_date?: string;
    expiry_date?: string;
    gender?: string;
    address?: string;
  },
) {
  const {
    data: result,
    error,
  } =
    await requireSupabase().functions.invoke(
      'dev-update-identity',
      {
        body: {
          registrationId,
          ...data,
        },
      },
    );

  if (error) {
    throw new Error(
      error.message ||
        'معلومات محفوظ نہیں ہو سکیں۔',
    );
  }

  if (!result?.ok) {
    throw new Error(
      'معلومات محفوظ نہیں ہو سکیں۔',
    );
  }

  return result;
}

export async function completeDevRegistration(
  registrationId: string,
  password: string,
) {
  const {
    data,
    error,
  } =
    await requireSupabase().functions.invoke(
      'dev-complete-registration',
      {
        body: {
          registrationId,
          password,
        },
      },
    );

  if (error) {
    throw new Error(
      error.message ||
        'رجسٹریشن مکمل نہیں ہو سکی۔',
    );
  }

  if (!data?.ok) {
    throw new Error(
      'رجسٹریشن مکمل نہیں ہو سکی۔',
    );
  }

  return data;
}

export async function runDevCnicOcr(
  registrationId: string,
) {
  const {
    data,
    error,
  } =
    await requireSupabase().functions.invoke(
      'dev-ocr-cnic',
      {
        body: {
          registrationId,
        },
      },
    );

  if (error) {
    throw new Error(
      error.message ||
        'شناختی کارڈ سے معلومات حاصل نہیں ہو سکیں۔',
    );
  }

  if (!data?.candidate) {
    throw new Error(
      'شناختی کارڈ سے معلومات حاصل نہیں ہو سکیں۔',
    );
  }

  return data.candidate;
}
