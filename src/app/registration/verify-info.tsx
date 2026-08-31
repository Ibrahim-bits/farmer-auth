import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AuthButton } from '@/components/auth/auth-button';
import { AuthScreen } from '@/components/auth/auth-screen';
import { AuthTextInput } from '@/components/auth/auth-text-input';
import { UrduText } from '@/components/auth/urdu-text';
import { COLORS, RADIUS, SPACING } from '@/constants/theme';
import {
  candidateToOcrResult,
  developmentOcrResult,
  type OcrCandidate,
} from '@/services/auth/ocr';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import {
  runDevCnicOcr,
  updateDevIdentityData,
} from '@/services/supabase/dev-registration';
import { supabaseCnicOcrGateway } from '@/services/supabase/ocr';
import {
  useRegistration,
  type OcrResult,
} from '@/state/registration-context';

export default function VerifyInfoScreen() {
  const {
    idBackConfirmed,
    cnicFrontPath,
    cnicBackPath,
    devRegistrationId,
    ocrData,
    setOcrData,
    confirmInfo,
  } = useRegistration();

  const [form, setForm] = useState<OcrResult>(
    ocrData ?? developmentOcrResult,
  );

  const [candidate, setCandidate] =
    useState<OcrCandidate>();

  const [loading, setLoading] = useState(
    !ocrData && isSupabaseConfigured,
  );

  const [error, setError] =
    useState<string>();

  useEffect(() => {
    if (!idBackConfirmed) {
      router.replace(
        '/registration/id-back',
      );
    }
  }, [idBackConfirmed]);

  useEffect(() => {
    if (
      ocrData ||
      !isSupabaseConfigured ||
      !cnicFrontPath ||
      !cnicBackPath
    ) {
      setLoading(false);
      return;
    }

    let active = true;

    const ocrRequest = devRegistrationId
      ? runDevCnicOcr(
          devRegistrationId,
        ).then((result) => ({
          full_name: {
            value: result.full_name,
            status: result.status,
            confidence: null,
          },

          father_or_husband_name: {
            value:
              result.father_or_husband_name
                ?.value ??
              null,
            status:
              result.father_or_husband_name
                ?.status ??
              'missing',
            confidence: null,
          },

          cnic_number: {
            value: result.cnic_number,
            status: result.status,
            confidence: null,
          },

          date_of_birth: {
            value: result.date_of_birth,
            status: result.status,
            confidence: null,
          },

          gender: {
            value:
              result.gender?.value ??
              null,
            status:
              result.gender?.status ??
              'missing',
            confidence: null,
          },

          address: {
            value:
              result.address?.value ??
              null,
            status:
              result.address?.status ??
              'missing',
            confidence: null,
          },

          date_of_issue: {
            value: result.issue_date,
            status: result.status,
            confidence: null,
          },

          date_of_expiry: {
            value: result.expiry_date,
            status: result.status,
            confidence: null,
          },

          requires_confirmation: true,
          identity_verified: false as const,
        }))
      : supabaseCnicOcrGateway.extractCnicData(
          cnicFrontPath,
          cnicBackPath,
        );

    ocrRequest
      .then((result) => {
        if (!active) return;

        const normalized =
          result as OcrCandidate;

        setCandidate(normalized);
        setForm(
          candidateToOcrResult(
            normalized,
          ),
        );
      })
      .catch(() => {
        if (active) {
          setError(
            'شناختی کارڈ سے معلومات حاصل نہیں ہو سکیں۔ براہِ کرم معلومات خود درج کریں۔',
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [
    cnicBackPath,
    cnicFrontPath,
    devRegistrationId,
    ocrData,
  ]);

  function update(
    field: keyof OcrResult,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setError(undefined);
  }

  async function continueToNextStep() {
    const normalizedCnic =
      form.cnicNumber
        .replace(/\s/g, '')
        .replace(/-/g, '');

    if (!form.fullName.trim()) {
      setError(
        'براہِ کرم اپنا نام درج کریں۔',
      );
      return;
    }

    if (
      !/^\d{13}$/.test(
        normalizedCnic,
      )
    ) {
      setError(
        'براہِ کرم درست شناختی کارڈ نمبر درج کریں۔',
      );
      return;
    }

    if (devRegistrationId) {
      try {
        await updateDevIdentityData(
          devRegistrationId,
          {
            full_name:
              form.fullName.trim(),

            father_name:
              form.fatherName.trim() ||
              undefined,

            cnic_number:
              normalizedCnic,

            date_of_birth:
              form.dateOfBirth ||
              undefined,

            issue_date:
              form.dateOfIssue ||
              undefined,

            expiry_date:
              form.dateOfExpiry ||
              undefined,

            gender:
              form.gender.trim() ||
              undefined,

            address:
              form.address.trim() ||
              undefined,
          },
        );
      } catch {
        setError(
          'معلومات محفوظ نہیں ہو سکیں۔ براہِ کرم دوبارہ کوشش کریں۔',
        );
        return;
      }
    }

    setOcrData({
      ...form,
      cnicNumber:
        normalizedCnic,
    });

    confirmInfo();

    if (devRegistrationId) {
      router.push(
        '/registration/seller-photo',
      );
      return;
    }

    router.push(
      '/registration/password',
    );
  }

  return (
    <AuthScreen
      currentStep={5}
      subtitle="شناختی کارڈ سے حاصل کی گئی معلومات کو غور سے چیک کریں۔ جو معلومات خالی رہ گئی ہیں وہ خود درج کریں، اور غلط معلومات کو درست کریں۔"
      title="اپنی معلومات کی تصدیق کریں"
      totalSteps={6}
      footer={
        <AuthButton
          label="واپس جائیں"
          onPress={() =>
            router.back()
          }
          variant="text"
        />
      }
    >
      <View style={styles.form}>
        <View style={styles.instructionCard}>
          <UrduText
            variant="label"
            style={
              styles.instructionTitle
            }
          >
            معلومات مکمل کرنا ضروری ہے
          </UrduText>

          <UrduText
            tone="secondary"
            variant="caption"
            style={
              styles.instructionText
            }
          >
            ہر خانے کو غور سے چیک کریں۔ اگر OCR کسی معلومات کو نہ پڑھ
            سکے تو وہ خانہ خالی ہوگا، اسے خود درج کریں۔
          </UrduText>
        </View>

        <View style={styles.sourceCard}>
          <UrduText
            tone="secondary"
            variant="caption"
          >
            یہ معلومات شناختی کارڈ کی تصویر سے حاصل کی گئی ہیں۔ حتمی تصدیق
            آپ کی طرف سے ہوگی۔
          </UrduText>
        </View>

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator
              color={
                COLORS.primary
              }
            />

            <UrduText>
              شناختی کارڈ پڑھا جا رہا ہے…
            </UrduText>
          </View>
        ) : null}

        {error ? (
          <UrduText
            tone="error"
            variant="caption"
            style={styles.error}
          >
            {error}
          </UrduText>
        ) : null}

        <AuthTextInput
          helperText={
            candidate?.full_name
              .status ===
            'uncertain'
              ? 'براہِ کرم تصدیق کریں'
              : undefined
          }
          label="پورا نام"
          onChangeText={(value) =>
            update(
              'fullName',
              value,
            )
          }
          value={
            form.fullName
          }
        />

        <AuthTextInput
          helperText={
            candidate
              ?.father_or_husband_name
              .status ===
            'uncertain'
              ? 'براہِ کرم تصدیق کریں'
              : undefined
          }
          label="والد / شوہر کا نام"
          onChangeText={(value) =>
            update(
              'fatherName',
              value,
            )
          }
          value={
            form.fatherName
          }
        />

        <AuthTextInput
          inputMode="numeric"
          keyboardType="number-pad"
          label="شناختی کارڈ نمبر"
          onChangeText={(value) =>
            update(
              'cnicNumber',
              value,
            )
          }
          value={
            form.cnicNumber
          }
        />

        <AuthTextInput
          label="تاریخ پیدائش"
          placeholder="YYYY-MM-DD"
          onChangeText={(value) =>
            update(
              'dateOfBirth',
              value,
            )
          }
          value={
            form.dateOfBirth
          }
        />

        <AuthTextInput
          label="تاریخ اجرا"
          placeholder="YYYY-MM-DD"
          onChangeText={(value) =>
            update(
              'dateOfIssue',
              value,
            )
          }
          value={
            form.dateOfIssue ??
            ''
          }
        />

        <AuthTextInput
          label="تاریخ میعاد"
          placeholder="YYYY-MM-DD"
          onChangeText={(value) =>
            update(
              'dateOfExpiry',
              value,
            )
          }
          value={
            form.dateOfExpiry ??
            ''
          }
        />

        <AuthTextInput
          label="صنف"
          onChangeText={(value) =>
            update(
              'gender',
              value,
            )
          }
          value={
            form.gender
          }
        />

        <AuthTextInput
          label="پتہ"
          multiline
          onChangeText={(value) =>
            update(
              'address',
              value,
            )
          }
          value={
            form.address
          }
        />

        <AuthButton
          disabled={loading}
          label="معلومات درست ہیں"
          onPress={
            continueToNextStep
          }
        />
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: SPACING.lg,
  },

  instructionCard: {
    backgroundColor:
      COLORS.primarySoft,
    borderRadius:
      RADIUS.md,
    padding:
      SPACING.md,
    gap: SPACING.xs,
  },

  instructionTitle: {
    textAlign: 'right',
  },

  instructionText: {
    textAlign: 'right',
    lineHeight: 24,
  },

  sourceCard: {
    backgroundColor:
      COLORS.white,
    borderColor:
      COLORS.border,
    borderRadius:
      RADIUS.md,
    borderWidth: 1,
    padding:
      SPACING.md,
  },

  loading: {
    alignItems: 'center',
    gap: SPACING.sm,
    padding:
      SPACING.lg,
  },

  error: {
    textAlign:
      'center',
  },
});