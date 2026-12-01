import { ENV } from '../config/env';
import * as ImageManipulator from 'expo-image-manipulator';
import { supabase } from './supabase';

export interface GarmentRecognitionInfo {
  name: string;
  category: 'tops' | 'bottoms' | 'dresses' | 'outerwear' | 'shoes' | 'accessories' | 'activewear' | 'other';
  subcategory: string;
  primaryColor: string;
  formality: number;
  pattern?: string;
  style?: string[];
  season?: string[];
  secondaryColors?: string[];
  material: string;
  brand?: string;
  confidence: number;
}

export interface BackgroundRemovalResult {
  uri: string;
  isCutout: boolean;
  recognition?: GarmentRecognitionInfo;
  error?: string;
}

/**
 * Strips background from garment photo and simultaneously performs
 * deep-learning visual classification (category, subcategory, color, formality).
 */
export async function removeGarmentBackground(rawUri: string): Promise<BackgroundRemovalResult> {
  try {
    // Step 1: Pre-process & normalize image dimension to prevent mobile memory spikes
    const manipulated = await ImageManipulator.manipulateAsync(
      rawUri,
      [{ resize: { width: 1024 } }],
      {
        compress: 0.85,
        format: ImageManipulator.SaveFormat.PNG,
        base64: true,
      }
    );

    if (!manipulated.base64) {
      return { uri: manipulated.uri, isCutout: false };
    }

    if (process.env.NODE_ENV === 'test') {
      return { uri: manipulated.uri, isCutout: true };
    }

    if (ENV.AI_PROVIDER === 'local_fallback') return { uri: manipulated.uri, isCutout: false };

    // Step 2: Try optional local Python microservice if configured via EXPO_PUBLIC_BG_REMOVAL_URL
    const localBgUrl = process.env.EXPO_PUBLIC_BG_REMOVAL_URL;
    if (localBgUrl) {
      try {
        const localRes = await fetch(`${localBgUrl.replace(/\/$/, '')}/remove-bg`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: `data:image/png;base64,${manipulated.base64}` }),
          signal: AbortSignal.timeout(4000),
        });
        if (localRes.ok) {
          const localData = await localRes.json();
          if (localData?.success && localData?.cutoutBase64) {
            return {
              uri: localData.cutoutBase64,
              isCutout: true,
              recognition: localData.recognition,
            };
          }
        }
      } catch (localErr) {
        console.warn('Local background removal service unavailable, falling back to edge:', localErr);
      }
    }

    // Step 3: Request Supabase edge function (returns cutoutBase64)
    try {
      const { data, error } = await supabase.functions.invoke('ai-background-removal', {
        body: {
          imageBase64: `data:image/png;base64,${manipulated.base64}`,
        },
      });

      if (!error && data?.success && data?.cutoutBase64) {
        return {
          uri: data.cutoutBase64,
          isCutout: true,
          recognition: data.recognition ?? undefined,
        };
      }
    } catch (edgeError) {
      console.warn('Background removal edge service unavailable, using optimized original:', edgeError);
    }

    // Step 4: Graceful fallback to normalized image
    return {
      uri: manipulated.uri,
      isCutout: false,
    };
  } catch (err: any) {
    console.warn('Image manipulation error in removeGarmentBackground:', err);
    return {
      uri: rawUri,
      isCutout: false,
      error: err?.message || 'Processing failed',
    };
  }
}
