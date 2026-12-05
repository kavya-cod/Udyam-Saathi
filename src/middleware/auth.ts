import type { NextFunction, Request, Response } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getBusinessForUser, getOrCreateUser } from '../db/users.ts';

export interface BusinessRecord {
  id: number;
  ownerUserId: number;
  name: string;
  ownerName: string | null;
  phone: string | null;
  address: string | null;
  gstin: string | null;
  isDemoMode: boolean;
  onboardingCompleted: boolean;
}

export interface AuthRequest extends Request {
  authUser?: DecodedIdToken;
  dbUser?: {
    id: number;
    uid: string;
    email: string;
    name: string | null;
    phone: string | null;
  };
  business?: BusinessRecord;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to access your shop workspace.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is missing.' });
    return;
  }

  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.authUser = decodedToken;

    const email = decodedToken.email || `${decodedToken.uid}@user.local`;
    const dbUser = await getOrCreateUser(
      decodedToken.uid,
      email,
      decodedToken.name
    );
    req.dbUser = dbUser;

    const business = await getBusinessForUser(dbUser.id);
    if (business) {
      req.business = business;
    }

    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
};

export const requireBusiness = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (!req.business) {
    res.status(403).json({
      error: 'Please complete your business setup first.',
      requiresOnboarding: true,
    });
    return;
  }
  next();
};
