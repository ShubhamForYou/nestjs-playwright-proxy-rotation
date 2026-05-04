import {
  BadGatewayException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { PlaywrightScraperService } from '../browser/playwright-scraper.service';
import { ContentCleanerService } from '../extraction/content-cleaner.service';
import { ProductExtractionLlmService } from '../extraction/product-extraction-llm.service';
import {
  ProductExtraction,
  ProductExtractionSchema,
} from '../validation/product-extraction.schema';
import { ScraperStrategy } from './scraper-strategy.interface';

@Injectable()
export class FlipkartScraperService implements ScraperStrategy {
  private readonly logger = new Logger(FlipkartScraperService.name);
  readonly platform = 'FLIPKART' as const;

  constructor(
    private readonly playwrightScraperService: PlaywrightScraperService,
    private readonly contentCleanerService: ContentCleanerService,
    private readonly productExtractionLlmService: ProductExtractionLlmService,
  ) {}

  async scrape(url: string): Promise<ProductExtraction> {
    try {
      const html = await this.playwrightScraperService.getHtml(url, this.platform);
      const cleanedContent = this.contentCleanerService.clean(html);

      const extractedJson =
        await this.productExtractionLlmService.extractProductJson(
          cleanedContent,
          url,
          this.platform,
        );

      return ProductExtractionSchema.parse(extractedJson);
    } catch (error) {
      this.logger.error(
        `Flipkart scraping failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );

      throw new BadGatewayException('Failed to scrape Flipkart product page.');
    }
  }
}