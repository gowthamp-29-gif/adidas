import { Router, type Response } from 'express';
import bcrypt from 'bcryptjs';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signAuthToken,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { countAdmins, createUser, findUserByEmail, findUserById, updateUser } from '../services/storeService.ts';
import { asCleanString, isValidEmail } from '../utils/validators.ts';

const router = Router();

function sanitizeUser(user: any) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || '',
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register
router.post('/register', async (req, res: Response) => {
  try {
    const name = asCleanString(req.body?.name, 80);
    const email = asCleanString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const phone = asCleanString(req.body?.phone, 30);

    if (!name || !isValidEmail(email) || password.length < 6) {
      res.status(400).json({ error: 'Provide valid name, email, and password (min 6 characters).' });
      return;
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUser({
      name,
      email,
      passwordHash,
      role: 'customer',
      phone,
    });

    const token = signAuthToken(user);
    setAuthCookie(req, res, token);
    res.status(201).json({ user: sanitizeUser(user), token });
  } catch (err) {
    res.status(500).json({ error: 'Registration failed: ' + (err as Error).message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res: Response) => {
  try {
    const email = asCleanString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }

    const user = await findUserByEmail(email);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAuthToken(user);
    setAuthCookie(req, res, token);
    res.json({ user: sanitizeUser(user), token });
  } catch (err) {
    res.status(500).json({ error: 'Login failed: ' + (err as Error).message });
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res: Response) => {
  clearAuthCookie(req, res);
  res.json({ ok: true });
});

// GET /api/auth/me
router.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.user });
});

// PUT /api/auth/profile
router.put('/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const name = asCleanString(req.body?.name, 80);
    const phone = asCleanString(req.body?.phone, 30);
    if (!name) {
      res.status(400).json({ error: 'Name is required.' });
      return;
    }
    const updated = await updateUser(req.user!._id, { name, phone });
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    res.status(500).json({ error: 'Could not update profile: ' + (err as Error).message });
  }
});

// PUT /api/auth/password
router.put('/password', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!currentPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Current password and new password (min 6 chars) are required.' });
      return;
    }

    const user = await findUserById(req.user!._id);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await updateUser(user._id, { passwordHash });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Password update failed: ' + (err as Error).message });
  }
});

// GET /api/auth/admin/status
router.get('/admin/status', async (_req, res: Response) => {
  const adminCount = await countAdmins();
  const envPasscodeSet = Boolean(process.env.ADMIN_SETUP_PASSCODE?.trim());
  res.json({ hasAdmin: adminCount > 0, envPasscodeSet });
});

// POST /api/auth/admin/claim — one-time first-run admin claim or env-passcode admin login/creation
router.post('/admin/claim', async (req, res: Response) => {
  try {
    const name = asCleanString(req.body?.name, 80) || 'Store Administrator';
    const email = asCleanString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';

    if (!isValidEmail(email) || password.length < 6) {
      res.status(400).json({ error: 'Provide valid admin email and password (min 6 characters).' });
      return;
    }

    const envPasscode = process.env.ADMIN_SETUP_PASSCODE?.trim();
    const existingAdmins = await countAdmins();

    if (envPasscode) {
      if (passcode !== envPasscode) {
        res.status(403).json({ error: 'Invalid admin setup passcode.' });
        return;
      }
    } else if (existingAdmins > 0) {
      res.status(403).json({ error: 'Admin account is already claimed. Sign in with your admin credentials.' });
      return;
    }

    const existingUser = await findUserByEmail(email);
    const passwordHash = await bcrypt.hash(password, 10);
    const user = existingUser
      ? await updateUser(existingUser._id, { name, passwordHash, role: 'admin' })
      : await createUser({ name, email, passwordHash, role: 'admin' });

    const token = signAuthToken(user);
    setAuthCookie(req, res, token);
    res.status(201).json({ user: sanitizeUser(user), token });
  } catch (err) {
    res.status(500).json({ error: 'Admin setup failed: ' + (err as Error).message });
  }
});

export default router;
