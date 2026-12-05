import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { businesses, users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, name?: string) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        name: name ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          ...(name ? { name } : {}),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}

export async function getBusinessForUser(userId: number) {
  try {
    const rows = await db
      .select()
      .from(businesses)
      .where(eq(businesses.ownerUserId, userId))
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    console.error('Database query failed in getBusinessForUser:', error);
    throw new Error('Failed to load business profile.', { cause: error });
  }
}
