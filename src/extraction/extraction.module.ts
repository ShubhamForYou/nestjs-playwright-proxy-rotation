import { Module } from '@nestjs/common';
import { ContentCleanerService } from './content-cleaner.service';
import { ProductExtractionLlmService } from './product-extraction-llm.service';

@Module({
  providers: [ContentCleanerService, ProductExtractionLlmService],
  exports: [ContentCleanerService, ProductExtractionLlmService],
})
export class ExtractionModule {}
