import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ScrapeProductDto } from './dto/scrape-product.dto';
import { ScrapeService } from './scrape.service';

@Controller('scrape')
export class ScrapeController {
  constructor(private readonly scrapeService: ScrapeService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async scrapeProduct(@Body() scrapeProductDto: ScrapeProductDto) {
    const data = await this.scrapeService.scrapeProduct(scrapeProductDto.url);

    return {
      success: true,
      message: 'Product extracted successfully',
      data,
    };
  }
}
