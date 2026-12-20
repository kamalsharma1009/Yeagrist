import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

// Keep each encoded photo under ~420 KB so a complaint doc with both citizen
// and repair photos stays safely below Firestore's 1 MiB document size limit.
export const MAX_BASE64_CHAR_LENGTH = 420000;

export function formatBase64DataUri(base64) {
  if (!base64) return null;
  if (base64.startsWith('data:image/')) return base64;
  return `data:image/jpeg;base64,${base64}`;
}

export function estimateBase64SizeKB(base64) {
  if (!base64) return 0;
  const raw = base64.replace(/^data:image\/\w+;base64,/, '');
  return Math.round((raw.length * 3) / 4 / 1024);
}

async function compressToBase64(uri, width, compress) {
  const result = await ImageManipulator.manipulateAsync(
    uri,
    [{ resize: { width } }],
    {
      compress,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    }
  );
  return result.base64 || '';
}

/**
 * Resizes, compresses, and Base64-encodes a local image URI for safe Firestore storage.
 * Throws a clear validation error if the encoded image still exceeds the safe limit.
 */
export async function processImageForFirestore(uri) {
  if (!uri) {
    throw new Error('No image selected.');
  }

  let base64 = await compressToBase64(uri, 900, 0.55);

  if (base64.length > MAX_BASE64_CHAR_LENGTH) {
    base64 = await compressToBase64(uri, 680, 0.38);
  }

  if (base64.length > MAX_BASE64_CHAR_LENGTH) {
    const sizeKB = estimateBase64SizeKB(base64);
    throw new Error(
      `Selected image is too large (${sizeKB} KB after compression). Please capture or choose a smaller photograph under 315 KB.`
    );
  }

  const dataUri = formatBase64DataUri(base64);
  return {
    base64: dataUri,
    sizeKB: estimateBase64SizeKB(dataUri),
  };
}

export async function captureImageWithCamera() {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error(
      'Camera permission was denied. Please enable camera access in your device settings to capture a photograph.'
    );
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    quality: 0.7,
  });

  if (result.canceled || !result.assets?.length) {
    return null;
  }

  return processImageForFirestore(result.assets[0].uri);
}

export async function selectImageFromGallery() {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error(
      'Gallery permission was denied. Please enable photo library access in your device settings.'
    );
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    quality: 0.7,
  });

  if (result.canceled || !result.assets?.length) {
    return null;
  }

  return processImageForFirestore(result.assets[0].uri);
}
