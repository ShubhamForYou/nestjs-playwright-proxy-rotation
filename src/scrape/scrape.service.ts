import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ScraperStrategyFactoryService } from '../strategies/scraper-strategy-factory.service';
import { detectPlatform } from '../utils/detect-platform';
import { ProductExtraction } from '../validation/product-extraction.schema';

@Injectable()
export class ScrapeService {
  private readonly logger = new Logger(ScrapeService.name);

  constructor(
    private readonly scraperStrategyFactoryService: ScraperStrategyFactoryService,
  ) {}

  async scrapeProduct(url: string): Promise<ProductExtraction> {
    try {
      const platform = detectPlatform(url);

      if (platform === 'UNKNOWN') {
        throw new BadRequestException(
          'Unsupported product URL. Only Amazon, Flipkart, and Meesho are supported.',
        );
      }

      this.logger.log(`Detected platform: ${platform}`);

      const strategy = this.scraperStrategyFactoryService.getStrategy(platform);

      return await strategy.scrape(url);
    } catch (error) {
      this.logger.error(
        `Scrape product failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );

      throw error;
    }
  }
}