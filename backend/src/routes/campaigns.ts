import { Router } from 'express';
import { ListCampaignsQuerySchema } from 'shared';
import * as service from '../services/campaign.service.js';
import { readLimiter } from '../middlewares/rate-limit.js';

export const campaignsRouter = Router();

campaignsRouter.get('/', readLimiter, async (req, res, next) => {
  try {
    const query = ListCampaignsQuerySchema.parse(req.query);
    const result = await service.listCampaigns(query);
    res.json(result);
  } catch (e) { next(e); }
});

campaignsRouter.get('/:identifier', readLimiter, async (req, res, next) => {
  try {
    const result = await service.findCampaign(req.params.identifier);
    res.json(result);
  } catch (e) { next(e); }
});
