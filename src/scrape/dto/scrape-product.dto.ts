import { IsNotEmpty, IsString, IsUrl } from 'class-validator';

export class ScrapeProductDto {
  @IsString()
  @IsNotEmpty()
  @IsUrl(
    {
      protocols: ['http', 'https'],
      require_protocol: true,
    },
    {
      message: 'url must be a valid http/https URL',
    },
  )
  url: string;
}
