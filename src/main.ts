import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  try {
    const app = await NestFactory.create(AppModule);

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    app.enableCors();

    const port = process.env.PORT || 3000;
    await app.listen(port);

    console.log(`Scraper service running on http://localhost:${port}`);
  } catch (error) {
    console.error('Failed to start scraper service:', error);
    process.exit(1);
  }
}

bootstrap();
