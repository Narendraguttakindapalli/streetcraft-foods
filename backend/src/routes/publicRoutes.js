import express from 'express';
import {
  getPublicStallMenu,
  createDraftOrder,
  getPublicOrderByNumber,
  getPublicStallDisplayBoard,
} from '../controllers/publicOrderController.js';

const router = express.Router();

router.get('/stalls/:slug/menu', getPublicStallMenu);
router.get('/stalls/:slug/display', getPublicStallDisplayBoard);
router.post('/stalls/:slug/orders', createDraftOrder);
router.get('/orders/:orderNumber', getPublicOrderByNumber);

export default router;