import { BadRequestException, Injectable } from '@nestjs/common';
import { Platform } from '../utils/detect-platform';
import { AmazonScraperService } from './amazon-scraper.service';
import { FlipkartScraperService } from './flipkart-scraper.service';
import { MeeshoScraperService } from './meesho-scraper.service';
import { ScraperStrategy } from './scraper-strategy.interface';

@Injectable()
export class ScraperStrategyFactoryService {
  constructor(
    private readonly amazonScraperService: AmazonScraperService,
    private readonly flipkartScraperService: FlipkartScraperService,
    private readonly meeshoScraperService: MeeshoScraperService,
  ) {}

  getStrategy(platform: Platform): ScraperStrategy {
    switch (platform) {
      case 'AMAZON':
        return this.amazonScraperService;

      case 'FLIPKART':
        return this.flipkartScraperService;

      case 'MEESHO':
        return this.meeshoScraperService;

      default:
        throw new BadRequestException(
          'Unsupported platform. Only Amazon, Flipkart, and Meesho are supported.',
        );
    }
  }
}