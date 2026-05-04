import { Module } from '@nestjs/common';
import { BrowserModule } from '../browser/browser.module';
import { ExtractionModule } from '../extraction/extraction.module';
import { AmazonScraperService } from './amazon-scraper.service';
import { FlipkartScraperService } from './flipkart-scraper.service';
import { MeeshoScraperService } from './meesho-scraper.service';
import { ScraperStrategyFactoryService } from './scraper-strategy-factory.service';

@Module({
  imports: [BrowserModule, ExtractionModule],
  providers: [
    AmazonScraperService,
    FlipkartScraperService,
    MeeshoScraperService,
    ScraperStrategyFactoryService,
  ],
  exports: [ScraperStrategyFactoryService],
})
export class StrategiesModule {}