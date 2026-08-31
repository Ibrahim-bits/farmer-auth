import { requireSupabase } from '@/lib/supabase/client';
import type { CnicOcrGateway, OcrCandidate } from '@/services/auth/ocr';

export const supabaseCnicOcrGateway: CnicOcrGateway = {
  async extractCnicData(cnicFrontPath, cnicBackPath): Promise<OcrCandidate> {
    const { data, error } = await requireSupabase().functions.invoke('ocr-cnic', { body: { cnicFrontPath, cnicBackPath } });
    if (error || !data?.candidate) throw new Error('OCR request failed');
    return data.candidate as OcrCandidate;
  },
};
