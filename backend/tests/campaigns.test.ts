import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/server.js';
import { authed, seedOne, cleanup, testToken } from './helpers.js';

describe('Campaigns API', () => {
  afterAll(async () => { await cleanup(); });

  describe('GET /api/campaigns', () => {
    it('returns paginated list with default params', async () => {
      const res = await authed(app).get('/api/campaigns');
      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.pagination).toMatchObject({ page: 1, pageSize: 20 });
    });

    it('filters by status', async () => {
      const res = await authed(app).get('/api/campaigns?status=ACTIVE');
      expect(res.status).toBe(200);
      for (const item of res.body.data) expect(item.status).toBe('ACTIVE');
    });

    it('rejects pageSize > 100', async () => {
      const res = await authed(app).get('/api/campaigns?pageSize=999');
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('finds by UUID when search is full uuid', async () => {
      const created = await seedOne({ slug: 'test-find-by-uuid' });
      const res = await authed(app).get(`/api/campaigns?search=${created.id}`);
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].id).toBe(created.id);
    });
  });

  describe('GET /api/campaigns/:identifier', () => {
    it('finds by slug', async () => {
      const created = await seedOne({ slug: 'test-find-by-slug' });
      const res = await authed(app).get(`/api/campaigns/${created.slug}`);
      expect(res.status).toBe(200);
      expect(res.body.slug).toBe(created.slug);
    });

    it('returns 404 with structured error', async () => {
      const res = await authed(app).get('/api/campaigns/does-not-exist-anywhere');
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('CAMPAIGN_NOT_FOUND');
    });
  });

  describe('POST /api/campaigns', () => {
    it('creates with valid body and returns 201', async () => {
      const slug = `test-create-${Date.now()}`;
      const res = await authed(app)
        .post('/api/campaigns')
        .send({
          name: 'Campanha de Teste',
          slug,
          status: 'DRAFT',
          regulationDescription: 'Descrição válida com pelo menos 20 caracteres.',
        });
      expect(res.status).toBe(201);
      expect(res.body.slug).toBe(slug);
      expect(res.body.id).toMatch(/^[0-9a-f-]{36}$/);
    });

    it('returns 409 on slug conflict', async () => {
      const first = await seedOne({ slug: 'test-conflict-source' });
      const res = await authed(app)
        .post('/api/campaigns')
        .send({
          name: 'Outra',
          slug: first.slug,
          status: 'DRAFT',
          regulationDescription: 'Descrição qualquer com 20+ caracteres.',
        });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('SLUG_CONFLICT');
    });

    it('rejects invalid slug format', async () => {
      const res = await authed(app)
        .post('/api/campaigns')
        .send({
          name: 'Teste teste',
          slug: 'Slug Inválido Com Espaço',
          status: 'DRAFT',
          regulationDescription: 'Descrição com pelo menos 20 caracteres.',
        });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details.slug?.[0]).toMatch(/letras minúsculas/);
    });
  });

  describe('PATCH /api/campaigns/:id', () => {
    it('updates description', async () => {
      const created = await seedOne();
      const updated = 'Descrição atualizada com mais de 20 caracteres.';
      const res = await authed(app)
        .patch(`/api/campaigns/${created.id}`)
        .send({ regulationDescription: updated });
      expect(res.status).toBe(200);
      expect(res.body.regulationDescription).toBe(updated);
    });

    it('rejects description < 20 chars', async () => {
      const created = await seedOne();
      const res = await authed(app)
        .patch(`/api/campaigns/${created.id}`)
        .send({ regulationDescription: 'curta' });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details.regulationDescription?.[0]).toMatch(/ao menos 20/);
    });

    it('rejects description > 3000 chars', async () => {
      const created = await seedOne();
      const res = await authed(app)
        .patch(`/api/campaigns/${created.id}`)
        .send({ regulationDescription: 'x'.repeat(3001) });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('updates slug respecting unique constraint', async () => {
      const a = await seedOne({ slug: 'test-slug-source' });
      const b = await seedOne({ slug: 'test-slug-target' });
      const conflict = await authed(app)
        .patch(`/api/campaigns/${a.id}`)
        .send({ slug: b.slug });
      expect(conflict.status).toBe(409);

      const ok = await authed(app)
        .patch(`/api/campaigns/${a.id}`)
        .send({ slug: 'test-slug-renamed' });
      expect(ok.status).toBe(200);
      expect(ok.body.slug).toBe('test-slug-renamed');
    });
  });

  describe('POST /api/campaigns/:id/regulation (upload)', () => {
    it('rejects non-PDF', async () => {
      const created = await seedOne();
      const res = await authed(app)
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
      const res = await authed(app)
        .post(`/api/campaigns/${created.id}/regulation`)
        .attach('file', pdfBuffer, { filename: 'test.pdf', contentType: 'application/pdf' });
      expect(res.status).toBe(200);
      expect(res.body.fileUrl).toMatch(/^\/files\/.+\.pdf$/);
    });
  });

  describe('DELETE /api/campaigns/:id/regulation', () => {
    it('clears file URL and persists', async () => {
      const created = await seedOne();
      const pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.from('x\n%%EOF')]);
      await authed(app)
        .post(`/api/campaigns/${created.id}/regulation`)
        .attach('file', pdf, { filename: 'a.pdf', contentType: 'application/pdf' });

      const del = await authed(app).delete(`/api/campaigns/${created.id}/regulation`);
      expect(del.status).toBe(200);
      expect(del.body.updatedAt).toBeTruthy();

      const after = await authed(app).get(`/api/campaigns/${created.id}`);
      expect(after.body.regulationFileUrl).toBeNull();
    });
  });

  describe('DELETE /api/campaigns/:id (soft-delete campanha)', () => {
    it('soft-deletes and esconde de leituras subsequentes', async () => {
      const created = await seedOne({ slug: 'test-soft-delete-target' });

      const del = await authed(app).delete(`/api/campaigns/${created.id}`);
      expect(del.status).toBe(200);
      expect(del.body.deletedAt).toBeTruthy();

      // GET detail filtra por deletedAt null → 404
      const detail = await authed(app).get(`/api/campaigns/${created.id}`);
      expect(detail.status).toBe(404);
      expect(detail.body.error.code).toBe('CAMPAIGN_NOT_FOUND');

      // GET list não inclui mais
      const list = await authed(app).get(`/api/campaigns?search=${created.id}`);
      expect(list.body.data).toHaveLength(0);
    });

    it('retorna 404 ao tentar deletar duas vezes', async () => {
      const created = await seedOne({ slug: 'test-double-delete' });
      await authed(app).delete(`/api/campaigns/${created.id}`);
      const second = await authed(app).delete(`/api/campaigns/${created.id}`);
      expect(second.status).toBe(404);
      expect(second.body.error.code).toBe('CAMPAIGN_NOT_FOUND');
    });
  });
});

describe('Auth API', () => {
  describe('GET /api/auth/me', () => {
    it('returns Demo user when token decodes to Demo claims', async () => {
      const res = await authed(app).get('/api/auth/me');
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: 'demo-user',
        email: 'demo@matilha.local',
        role: 'admin',
      });
    });

    it('rejects request without token when REQUIRE_AUTH=true', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('POST /api/auth/dev-token', () => {
    it('issues a JWT in non-production env', async () => {
      const res = await request(app).post('/api/auth/dev-token');
      expect(res.status).toBe(200);
      expect(res.body.token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
      expect(res.body.expiresAt).toBeTruthy();
    });
  });

  describe('Protected endpoints', () => {
    it('GET /api/campaigns returns 401 without Authorization header', async () => {
      const res = await request(app).get('/api/campaigns');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('GET /api/campaigns returns 200 with valid Bearer token', async () => {
      const res = await request(app)
        .get('/api/campaigns')
        .set('Authorization', `Bearer ${testToken}`);
      expect(res.status).toBe(200);
    });
  });
});
