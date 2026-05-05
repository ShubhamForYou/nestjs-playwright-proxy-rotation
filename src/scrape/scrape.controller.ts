import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { ProxyPoolService } from '../proxy/proxy-pool.service';
import { ScrapeProductDto } from './dto/scrape-product.dto';
import { ScrapeService } from './scrape.service';

@Controller('scrape')
export class ScrapeController {
  constructor(
    private readonly scrapeService: ScrapeService,
    private readonly proxyPoolService: ProxyPoolService,
  ) {}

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

  @Get('proxy-stats')
  getProxyStats() {
    return {
      success: true,
      message: 'Proxy pool stats fetched successfully',
      data: this.proxyPoolService.getProxyStats(),
    };
  }
}
