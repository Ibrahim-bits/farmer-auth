import {
  CompareFacesCommand,
  RekognitionClient,
} from 'npm:@aws-sdk/client-rekognition@3.972.0';

// Development starting point only; calibrate with real test data before production use.
export const FACE_MATCH_THRESHOLD = 90;
export const MAX_FACE_IMAGE_BYTES = 5 * 1024 * 1024;

export type FaceVerificationResult = {
  ok: true;
  matched: boolean;
  similarity: number;
  reason?: 'no_face_match' | 'no_comparable_face';
};

function hasSupportedImageSignature(bytes: Uint8Array) {
  const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  const isWebp = bytes.length >= 12 && new TextDecoder().decode(bytes.slice(0, 4)) === 'RIFF' && new TextDecoder().decode(bytes.slice(8, 12)) === 'WEBP';
  return isJpeg || isPng || isWebp;
}

export function decodeFaceImage(value: unknown) {
  if (typeof value !== 'string' || !value || value.length > Math.ceil(MAX_FACE_IMAGE_BYTES * 4 / 3) + 8) return null;
  const normalized = value.replace(/^data:image\/(?:jpeg|jpg|png|webp);base64,/i, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(normalized)) return null;
  try {
    const binary = atob(normalized);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return bytes.length > 0 && bytes.length <= MAX_FACE_IMAGE_BYTES && hasSupportedImageSignature(bytes) ? bytes : null;
  } catch {
    return null;
  }
}

export function validStoredFaceImage(bytes: Uint8Array) {
  return bytes.length > 0 && bytes.length <= MAX_FACE_IMAGE_BYTES && hasSupportedImageSignature(bytes);
}

export async function compareFaces(referenceImage: Uint8Array, currentImage: Uint8Array): Promise<{ result?: FaceVerificationResult; unavailable?: true }> {
  const accessKeyId = Deno.env.get('AWS_ACCESS_KEY_ID');
  const secretAccessKey = Deno.env.get('AWS_SECRET_ACCESS_KEY');
  const region = Deno.env.get('AWS_REGION') ?? 'ap-south-1';
  if (!accessKeyId || !secretAccessKey || !region) return { unavailable: true };

  try {
    const rekognition = new RekognitionClient({ region, credentials: { accessKeyId, secretAccessKey } });
    const response = await rekognition.send(new CompareFacesCommand({
      SourceImage: { Bytes: referenceImage },
      TargetImage: { Bytes: currentImage },
      SimilarityThreshold: 0,
      QualityFilter: 'AUTO',
    }));
    const similarity = Math.max(0, ...(response.FaceMatches ?? []).map((match) => match.Similarity ?? 0));
    if (similarity === 0) return { result: { ok: true, matched: false, similarity: 0, reason: 'no_face_match' } };
    return { result: { ok: true, matched: similarity >= FACE_MATCH_THRESHOLD, similarity: Number(similarity.toFixed(2)) } };
  } catch (error) {
    const name = error instanceof Error ? error.name : '';
    console.error('Development face comparison failed:', name || 'Unknown error');
    if (name === 'InvalidParameterException') return { result: { ok: true, matched: false, similarity: 0, reason: 'no_comparable_face' } };
    return { unavailable: true };
  }
}
