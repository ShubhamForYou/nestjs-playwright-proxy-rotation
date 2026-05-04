import { Module } from '@nestjs/common';
import { PlaywrightScraperService } from './playwright-scraper.service';

@Module({
  providers: [PlaywrightScraperService]
})
export class BrowserModule {}
