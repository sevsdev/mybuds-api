import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { ORIGIN_VERIFY_HEADER } from '../src/shared/infrastructure/http/origin-verify.guard.js';
import { bootApp } from './support/boot-app.js';
import { ProbeController } from './support/probe.controller.js';

// Hoisted above the imports: ConfigModule validates the environment when
// AppModule is imported, so the secret must exist before that.
const SECRET = vi.hoisted(() => {
  const value = 'e2e-origin-verify-secret-0123456789';
  process.env.ORIGIN_VERIFY_SECRET = value;
  return value;
});

describe('Origin verification (e2e), secret configured as in production', () => {
  let app: INestApplication<App>;
  beforeAll(async () => {
    app = await bootApp({ controllers: [ProbeController] });
  });
  afterAll(async () => {
    await app.close();
    delete process.env.ORIGIN_VERIFY_SECRET;
  });

  // Guards: anyone who finds the Render URL skipping the edge.
  it('rejects a request without the header', () => {
    return request(app.getHttpServer()).get('/api/v1/probe').expect(403);
  });

  it('rejects a request with a wrong secret', () => {
    return request(app.getHttpServer())
      .get('/api/v1/probe')
      .set(ORIGIN_VERIFY_HEADER, 'guessed')
      .expect(403);
  });

  it('lets a request from the edge through', () => {
    return request(app.getHttpServer())
      .get('/api/v1/probe')
      .set(ORIGIN_VERIFY_HEADER, SECRET)
      .expect(200)
      .expect({ reached: true });
  });

  // Guards: Render's health check failing (instance marked unhealthy) and the
  // deploy smoke test failing, since both call Render directly.
  it('keeps the health check open without the header', () => {
    return request(app.getHttpServer()).get('/api/v1/health').expect(200);
  });
});
