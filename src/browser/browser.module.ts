import { Module } from '@nestjs/common';
import { ProxyModule } from '../proxy/proxy.module';
import { PlaywrightScraperService } from './playwright-scraper.service';

@Module({
  imports: [ProxyModule],
  providers: [PlaywrightScraperService],
  exports: [PlaywrightScraperService],
})
export class BrowserModule {}