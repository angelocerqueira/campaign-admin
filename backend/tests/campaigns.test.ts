import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/server.js';
import { seedOne, cleanup } from './helpers.js';

describe('Campaigns API', () => {
  afterAll(async () => { await cleanup(); });

  describe('GET /api/campaigns', () => {
    it('returns paginated list with default params', async () => {
      const res = await request(app).get('/api/campaigns');
      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.pagination).toMatchObject({ page: 1, pageSize: 20 });
    });

    it('filters by status', async () => {
      const res = await request(app).get('/api/campaigns?status=ACTIVE');
      expect(res.status).toBe(200);
      for (const item of res.body.data) expect(item.status).toBe('ACTIVE');
    });

    it('rejects pageSize > 100', async () => {
      const res = await request(app).get('/api/campaigns?pageSize=999');
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/campaigns/:identifier', () => {
    it('finds by slug', async () => {
      const created = await seedOne({ slug: 'test-find-by-slug' });
      const res = await request(app).get(`/api/campaigns/${created.slug}`);
      expect(res.status).toBe(200);
      expect(res.body.slug).toBe(created.slug);
    });

    it('returns 404 with structured error', async () => {
      const res = await request(app).get('/api/campaigns/does-not-exist-anywhere');
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('CAMPAIGN_NOT_FOUND');
    });
  });

  describe('PATCH /api/campaigns/:id', () => {
    it('updates description', async () => {
      const created = await seedOne();
      const res = await request(app)
        .patch(`/api/campaigns/${created.id}`)
        .send({ regulationDescription: 'updated' });
      expect(res.status).toBe(200);
      expect(res.body.regulationDescription).toBe('updated');
    });

    it('rejects description > 3000 chars', async () => {
      const created = await seedOne();
      const res = await request(app)
        .patch(`/api/campaigns/${created.id}`)
        .send({ regulationDescription: 'x'.repeat(3001) });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/campaigns/:id/regulation', () => {
    it('rejects non-PDF', async () => {
      const created = await seedOne();
      const res = await request(app)
        .post(`/api/campaigns/${created.id}/regulation`)
        .attach('file', Buffer.from('hello world'), 'fake.txt');
      expect(res.status).toBe(415);
      expect(res.body.error.code).toBe('INVALID_MIME_TYPE');
    });

    it('accepts valid PDF (magic bytes)', async () => {
      const created = await seedOne();
      const pdfBuffer = Buffer.concat([
        Buffer.from('%PDF-1.4\n'),
        Buffer.from('1 0 obj\n<< >>\nendobj\n%%EOF'),
      ]);
      const res = await request(app)
        .post(`/api/campaigns/${created.id}/regulation`)
        .attach('file', pdfBuffer, { filename: 'test.pdf', contentType: 'application/pdf' });
      expect(res.status).toBe(200);
      expect(res.body.fileUrl).toMatch(/^\/files\/.+\.pdf$/);
    });
  });
});
