import { Module } from '@nestjs/common';
import { ScraperStrategyFactoryService } from './scraper-strategy-factory.service';
import { AmazonScraperService } from './amazon-scraper.service';
import { FlipkartScraperService } from './flipkart-scraper.service';
import { MeeshoScraperService } from './meesho-scraper.service';

@Module({
  providers: [ScraperStrategyFactoryService, AmazonScraperService, FlipkartScraperService, MeeshoScraperService]
})
export class StrategiesModule {}
