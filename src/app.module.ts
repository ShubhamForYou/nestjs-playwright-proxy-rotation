import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ScrapeModule } from './scrape/scrape.module';
import { ProxyModule } from './proxy/proxy.module';
import { BrowserModule } from './browser/browser.module';
import { ExtractionModule } from './extraction/extraction.module';
import { StrategiesModule } from './strategies/strategies.module';

@Module({
  imports: [ScrapeModule, ProxyModule, BrowserModule, ExtractionModule, StrategiesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
