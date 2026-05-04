import { Module } from '@nestjs/common';
import { ProxyModule } from '../proxy/proxy.module';
import { AmazonPagePreparerService } from './page-preparers/amazon-page-preparer.service';
import { FlipkartPagePreparerService } from './page-preparers/flipkart-page-preparer.service';
import { PlaywrightScraperService } from './playwright-scraper.service';

@Module({
  imports: [ProxyModule],
  providers: [
    PlaywrightScraperService,
    AmazonPagePreparerService,
    FlipkartPagePreparerService,
  ],
  exports: [PlaywrightScraperService],
})
export class BrowserModule {}
