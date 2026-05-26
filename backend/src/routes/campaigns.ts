import { Router } from 'express';
import {
  CreateCampaignBodySchema,
  ListCampaignsQuerySchema,
  UpdateCampaignBodySchema,
} from 'shared';
import * as service from '../services/campaign.service.js';
import * as files from '../services/file.service.js';
import { pdfUpload, handleMulterError } from '../middlewares/upload.js';
import { readLimiter, writeLimiter, uploadLimiter } from '../middlewares/rate-limit.js';
import { AppError } from '../lib/errors.js';

export const campaignsRouter = Router();

campaignsRouter.get('/', readLimiter, async (req, res, next) => {
  try {
    const query = ListCampaignsQuerySchema.parse(req.query);
    const result = await service.listCampaigns(query);
    res.json(result);
  } catch (e) { next(e); }
});

campaignsRouter.post('/', writeLimiter, async (req, res, next) => {
  try {
    const body = CreateCampaignBodySchema.parse(req.body);
    const created = await service.createCampaign(body);
    res.status(201).json(created);
  } catch (e) { next(e); }
});

campaignsRouter.get('/:identifier', readLimiter, async (req, res, next) => {
  try {
    const result = await service.findCampaign(req.params.identifier);
    res.json(result);
  } catch (e) { next(e); }
});

campaignsRouter.patch('/:id', writeLimiter, async (req, res, next) => {
  try {
    const body = UpdateCampaignBodySchema.parse(req.body);
    const result = await service.updateCampaign(req.params.id, body);
    res.json(result);
  } catch (e) { next(e); }
});

campaignsRouter.delete('/:id', writeLimiter, async (req, res, next) => {
  try {
    const result = await service.softDeleteCampaign(req.params.id);
    // Limpa PDFs anexados do disco (best-effort, não bloqueia a resposta)
    await Promise.all(result.filesToCleanup.map((url) => files.deletePdfByUrl(url)));
    res.json({ deletedAt: result.deletedAt });
  } catch (e) { next(e); }
});

const uploadEndpoint = (field: 'regulationFileUrl' | 'instructionFileUrl') =>
  async (req: import('express').Request, res: import('express').Response, next: import('express').NextFunction) => {
    pdfUpload(req, res, async (uploadErr) => {
      if (uploadErr) return next(handleMulterError(uploadErr));
      if (!req.file) return next(new AppError(400, 'INVALID_FILE', 'Nenhum arquivo enviado'));

      try {
        files.validatePdf(req.file.buffer, req.file.mimetype);
        const newUrl = await files.savePdf(req.file.buffer);
        const result = await service.updateFileUrl(req.params.id, field, newUrl);
        await files.deletePdfByUrl(result.previousUrl);
        res.json({ fileUrl: result.fileUrl, updatedAt: result.updatedAt });
      } catch (e) { next(e); }
    });
  };

campaignsRouter.post('/:id/regulation', uploadLimiter, uploadEndpoint('regulationFileUrl'));
campaignsRouter.post('/:id/instruction', uploadLimiter, uploadEndpoint('instructionFileUrl'));

const deleteFileEndpoint = (field: 'regulationFileUrl' | 'instructionFileUrl') =>
  async (req: import('express').Request, res: import('express').Response, next: import('express').NextFunction) => {
    try {
      const result = await service.clearFileUrl(req.params.id, field);
      await files.deletePdfByUrl(result.previousUrl);
      res.json({ updatedAt: result.updatedAt });
    } catch (e) { next(e); }
  };

campaignsRouter.delete('/:id/regulation', writeLimiter, deleteFileEndpoint('regulationFileUrl'));
campaignsRouter.delete('/:id/instruction', writeLimiter, deleteFileEndpoint('instructionFileUrl'));
