import { ProductExtraction } from '../validation/product-extraction.schema';
import { Platform } from '../utils/detect-platform';

export interface ScraperStrategy {
  platform: Exclude<Platform, 'UNKNOWN'>;
  scrape(url: string): Promise<ProductExtraction>;
}
