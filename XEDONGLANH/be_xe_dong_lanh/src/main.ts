import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as cookieParser from 'cookie-parser';
import * as os from 'os';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api');
  const corsOriginRaw = config.getOrThrow<string>('CORS_ORIGIN');
  const corsOrigin = corsOriginRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigin.length > 1 ? corsOrigin : corsOrigin[0],
    credentials: true,
  });
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Xe Dong Lanh Monitoring API')
    .setDescription('Realtime cold-chain fleet monitoring backend')
    .setVersion('1.0')
    .addBearerAuth()
    .addApiKey(
      { type: 'apiKey', name: 'x-api-key', in: 'header' },
      'telemetry-key',
    )
    .build();
  SwaggerModule.setup(
    'api/docs',
    app,
    SwaggerModule.createDocument(app, swaggerConfig),
  );

  const port = config.get<number>('PORT', 3001);
  const host = config.get<string>('HOST', '0.0.0.0');
  await app.listen(port, host);

  const address = await app.getUrl();
  const networkIps = Object.values(os.networkInterfaces())
    .flatMap((entries) => entries ?? [])
    .filter((entry) => entry && entry.family === 'IPv4' && !entry.internal)
    .map((entry) => entry.address);

  console.log(`[BOOT] Backend listening at: ${address}`);
  console.log(`[BOOT] Host binding: ${host}:${port}`);
  console.log(
    `[BOOT] LAN URLs: ${networkIps.map((ip) => `http://${ip}:${port}`).join(', ') || 'none found'}`,
  );
  console.log(`[BOOT] Telemetry endpoint: ${address}/api/telemetry/ingest`);
  console.log(`[BOOT] Swagger docs: ${address}/api/docs`);
}

void bootstrap();
