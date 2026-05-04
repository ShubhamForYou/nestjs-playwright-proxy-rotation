import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BrowserModule } from './browser/browser.module';
import { ExtractionModule } from './extraction/extraction.module';
import { ProxyModule } from './proxy/proxy.module';
import { ScrapeModule } from './scrape/scrape.module';
import { StrategiesModule } from './strategies/strategies.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ProxyModule,
    BrowserModule,
    ExtractionModule,
    StrategiesModule,
    ScrapeModule,
  ],
})
export class AppModule {}