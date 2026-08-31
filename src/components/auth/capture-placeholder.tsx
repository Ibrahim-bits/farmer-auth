import {
  CameraView,
  useCameraPermissions,
} from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import {
  MaterialCommunityIcons,
} from '@expo/vector-icons';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import {
  useRef,
  useState,
} from 'react';

import {
  COLORS,
  RADIUS,
  SPACING,
} from '@/constants/theme';
import { UrduText } from './urdu-text';

export type CaptureAsset = {
  uri: string;
  width: number;
  height: number;
  mimeType: string;
  fileSize?: number;
};

type CapturePlaceholderProps = {
  title: string;
  instruction: string;
  asset: CaptureAsset | null;
  onAsset: (
    asset: CaptureAsset,
  ) => void;
  onRetake: () => void;
  error?: string;

  /**
   * "face" shows an oval positioning guide.
   * "document" shows the normal rectangular guide.
   */
  guide?: 'face' | 'document';

  /**
   * Face camera for seller photo.
   * Back camera for CNIC.
   */
  facing?: 'front' | 'back';
};

export function CapturePlaceholder({
  title,
  instruction,
  asset,
  onAsset,
  onRetake,
  error,
  guide = 'document',
  facing = 'back',
}: CapturePlaceholderProps) {
  const [
    permission,
    requestPermission,
  ] = useCameraPermissions();

  const [cameraReady, setCameraReady] =
    useState(false);

  const [cameraError, setCameraError] =
    useState(false);

  const cameraRef =
    useRef<CameraView>(null);

  async function pickImage() {
    const result =
      await ImagePicker.launchImageLibraryAsync(
        {
          allowsEditing: false,
          mediaTypes:
            ImagePicker.MediaTypeOptions
              .Images,
          quality: 0.8,
        },
      );

    if (
      !result.canceled &&
      result.assets[0]
    ) {
      const picked =
        result.assets[0];

      onAsset({
        uri: picked.uri,
        width: picked.width,
        height: picked.height,
        mimeType:
          picked.mimeType ??
          'image/jpeg',
        fileSize:
          picked.fileSize,
      });
    }
  }

  async function takePicture() {
    if (
      !cameraReady ||
      !cameraRef.current
    ) {
      return;
    }

    try {
      const picture =
        await cameraRef.current
          .takePictureAsync({
            quality: 0.8,
          });

      if (picture) {
        onAsset({
          uri: picture.uri,
          width: picture.width,
          height: picture.height,
          mimeType: 'image/jpeg',
        });
      }
    } catch {
      setCameraError(true);
    }
  }

  const isFace =
    guide === 'face';

  return (
    <View style={styles.container}>
      <View
        style={
          isFace
            ? styles.faceCameraFrame
            : styles.cameraFrame
        }
      >
        {asset ? (
          <Image
            accessibilityLabel="گرفت کی گئی تصویر"
            source={{
              uri: asset.uri,
            }}
            style={
              isFace
                ? styles.facePreview
                : styles.preview
            }
          />
        ) : permission?.granted &&
          !cameraError ? (
          <>
            <CameraView
              facing={facing}
              onCameraReady={() =>
                setCameraReady(true)
              }
              onMountError={() =>
                setCameraError(true)
              }
              ref={cameraRef}
              style={styles.camera}
            />

            {isFace ? (
              <View
                pointerEvents="none"
                style={
                  styles.faceGuideLayer
                }
              >
                <View
                  style={
                    styles.faceOval
                  }
                />
              </View>
            ) : (
              <View
                pointerEvents="none"
                style={
                  styles.documentGuideLayer
                }
              >
                <View
                  style={
                    styles.documentGuide
                  }
                />
              </View>
            )}
          </>
        ) : (
          <View style={styles.frame}>
            <MaterialCommunityIcons
              color={COLORS.primary}
              name={
                cameraError
                  ? 'camera-off-outline'
                  : 'camera-outline'
              }
              size={52}
            />

            <UrduText
              variant="label"
              style={
                styles.frameTitle
              }
            >
              {cameraError
                ? 'کیمرہ دستیاب نہیں'
                : 'کیمرے کی اجازت درکار ہے'}
            </UrduText>

            <UrduText
              tone="secondary"
              variant="caption"
              style={
                styles.frameInstruction
              }
            >
              {cameraError
                ? 'آپ تصویر منتخب کر کے جاری رکھ سکتے ہیں۔'
                : instruction}
            </UrduText>
          </View>
        )}
      </View>

      {isFace ? (
        <View style={styles.faceInstruction}>
          <UrduText
            variant="label"
            style={
              styles.faceInstructionTitle
            }
          >
            اپنا چہرہ بیضوی فریم کے اندر رکھیں
          </UrduText>

          <UrduText
            tone="secondary"
            variant="caption"
            style={
              styles.faceInstructionText
            }
          >
            چہرہ سیدھا رکھیں اور اچھی روشنی میں تصویر لیں۔
          </UrduText>
        </View>
      ) : (
        <UrduText
          tone="secondary"
          variant="caption"
          style={
            styles.documentInstruction
          }
        >
          {instruction}
        </UrduText>
      )}

      {error ? (
        <UrduText
          tone="error"
          variant="caption"
          style={styles.error}
        >
          {error}
        </UrduText>
      ) : null}

      {!asset &&
      !permission?.granted &&
      !cameraError ? (
        <Pressable
          accessibilityRole="button"
          onPress={
            requestPermission
          }
          style={({
            pressed,
          }) => [
            styles.captureButton,
            pressed &&
              styles.pressed,
          ]}
        >
          <MaterialCommunityIcons
            color={COLORS.white}
            name="camera"
            size={21}
          />

          <UrduText
            tone="inverse"
            variant="label"
          >
            کیمرہ کھولیں
          </UrduText>
        </Pressable>
      ) : null}

      {asset ||
      cameraError ||
      permission?.granted ? (
        <Pressable
          accessibilityRole="button"
          onPress={
            asset
              ? onRetake
              : cameraError
                ? pickImage
                : takePicture
          }
          style={({
            pressed,
          }) => [
            styles.captureButton,
            pressed &&
              styles.pressed,
          ]}
        >
          <MaterialCommunityIcons
            color={COLORS.white}
            name={
              asset
                ? 'camera-retake-outline'
                : cameraError
                  ? 'image-plus'
                  : 'camera'
            }
            size={21}
          />

          <UrduText
            tone="inverse"
            variant="label"
          >
            {asset
              ? 'دوبارہ تصویر لیں'
              : cameraError
                ? 'تصویر منتخب کریں'
                : 'تصویر لیں'}
          </UrduText>
        </Pressable>
      ) : null}

      <UrduText
        tone="secondary"
        variant="caption"
        style={styles.title}
      >
        {title}
      </UrduText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.md,
  },

  cameraFrame: {
    aspectRatio: 1.35,
    backgroundColor: '#1D2B20',
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    position: 'relative',
  },

  faceCameraFrame: {
    aspectRatio: 0.82,
    backgroundColor: '#1D2B20',
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    position: 'relative',
  },

  camera: {
    flex: 1,
  },

  frame: {
    alignItems: 'center',
    aspectRatio: 1.35,
    backgroundColor:
      COLORS.primarySoft,
    borderColor:
      COLORS.primary,
    borderRadius: RADIUS.lg,
    borderStyle: 'dashed',
    borderWidth: 2,
    justifyContent: 'center',
    padding: SPACING.lg,
  },

  preview: {
    aspectRatio: 1.35,
    backgroundColor: '#E6EEE7',
    borderRadius: RADIUS.lg,
    resizeMode: 'contain',
    width: '100%',
  },

  facePreview: {
    backgroundColor: '#E6EEE7',
    height: '100%',
    resizeMode: 'cover',
    width: '100%',
  },

  frameTitle: {
    marginTop: SPACING.md,
    textAlign: 'center',
  },

  frameInstruction: {
    marginTop: SPACING.xs,
    textAlign: 'center',
  },

  documentGuideLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },

  documentGuide: {
    borderColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderStyle: 'dashed',
    borderWidth: 2,
    height: '58%',
    width: '82%',
  },

  faceGuideLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },

  faceOval: {
    borderColor: COLORS.white,
    borderRadius: 999,
    borderWidth: 3,
    height: '64%',
    width: '62%',
  },

  faceInstruction: {
    alignItems: 'center',
    gap: SPACING.xs,
    paddingHorizontal:
      SPACING.sm,
  },

  faceInstructionTitle: {
    textAlign: 'center',
  },

  faceInstructionText: {
    lineHeight: 24,
    textAlign: 'center',
  },

  documentInstruction: {
    lineHeight: 24,
    textAlign: 'center',
  },

  captureButton: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor:
      COLORS.primary,
    borderRadius: RADIUS.md,
    flexDirection: 'row-reverse',
    gap: SPACING.sm,
    minHeight: 54,
    paddingHorizontal:
      SPACING.lg,
  },

  pressed: {
    opacity: 0.84,
  },

  error: {
    textAlign: 'center',
  },

  title: {
    textAlign: 'center',
  },
});