import { Router, type Response } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  createAddressForUser,
  deleteAddressForUser,
  listAddressesForUser,
  updateAddressForUser,
} from '../services/storeService.ts';
import { asCleanString, isValidEmail } from '../utils/validators.ts';

const router = Router();

function parseAddressBody(body: any) {
  const fullName = asCleanString(body?.fullName, 100);
  const phone = asCleanString(body?.phone, 30);
  const email = asCleanString(body?.email, 120).toLowerCase();
  const houseNumber = asCleanString(body?.houseNumber, 60);
  const street = asCleanString(body?.street, 160);
  const city = asCleanString(body?.city, 80);
  const state = asCleanString(body?.state, 80);
  const postalCode = asCleanString(body?.postalCode, 30);
  const country = asCleanString(body?.country, 80);
  const isDefault = Boolean(body?.isDefault);

  if (!fullName || !phone || !isValidEmail(email) || !houseNumber || !street || !city || !state || !postalCode || !country) {
    return null;
  }

  return { fullName, phone, email, houseNumber, street, city, state, postalCode, country, isDefault };
}

router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const addresses = await listAddressesForUser(req.user!._id);
    res.json({ addresses });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load addresses: ' + (err as Error).message });
  }
});

router.post('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const parsed = parseAddressBody(req.body);
    if (!parsed) {
      res.status(400).json({ error: 'All address fields including valid email are required.' });
      return;
    }
    const address = await createAddressForUser(req.user!._id, parsed);
    res.status(201).json({ address });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save address: ' + (err as Error).message });
  }
});

router.put('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.body && Object.keys(req.body).length === 1 && req.body.isDefault === true) {
      const updated = await updateAddressForUser(req.user!._id, req.params.id, { isDefault: true });
      if (!updated) {
        res.status(404).json({ error: 'Address not found' });
        return;
      }
      res.json({ address: updated });
      return;
    }
    const parsed = parseAddressBody(req.body);
    if (!parsed) {
      res.status(400).json({ error: 'All address fields including valid email are required.' });
      return;
    }
    const updated = await updateAddressForUser(req.user!._id, req.params.id, parsed);
    if (!updated) {
      res.status(404).json({ error: 'Address not found' });
      return;
    }
    res.json({ address: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update address: ' + (err as Error).message });
  }
});

router.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const ok = await deleteAddressForUser(req.user!._id, req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Address not found' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete address: ' + (err as Error).message });
  }
});

export default router;
