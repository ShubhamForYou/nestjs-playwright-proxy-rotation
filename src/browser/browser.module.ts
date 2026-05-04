import { Module } from '@nestjs/common';
import { ProxyModule } from '../proxy/proxy.module';
import { AmazonPagePreparerService } from './page-preparers/amazon-page-preparer.service';
import { PlaywrightScraperService } from './playwright-scraper.service';

@Module({
  imports: [ProxyModule],
  providers: [PlaywrightScraperService, AmazonPagePreparerService],
  exports: [PlaywrightScraperService],
})
export class BrowserModule {}