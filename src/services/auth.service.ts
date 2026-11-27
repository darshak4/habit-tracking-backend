import { query, getClient } from '../config/database';
import { hashPassword, comparePassword } from '../utils/password';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { AppError } from '../middleware/errorHandler';

export interface RegisterDTO {
  name: string;
  email: string;
  password: string;
}

export interface LoginDTO {
  email: string;
  password: string;
}

export class AuthService {
  static async register(data: RegisterDTO) {
    const client = await getClient();
    try {
      await client.query('BEGIN');

      const existingUser = await client.query('SELECT id FROM users WHERE email = $1', [
        data.email.toLowerCase(),
      ]);
      if (existingUser.rows.length > 0) {
        throw new AppError('User with this email already exists', 409);
      }

      const passwordHash = await hashPassword(data.password);

      // Insert User
      const userRes = await client.query(
        `INSERT INTO users (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email, created_at`,
        [data.name, data.email.toLowerCase(), passwordHash]
      );
      const user = userRes.rows[0];

      // Insert Profile
      const profileRes = await client.query(
        `INSERT INTO profiles (user_id, xp, level, points, badges)
         VALUES ($1, 0, 1, 0, '{}'::text[])
         RETURNING xp, level, points, badges, avatar_url, bio`,
        [user.id]
      );
      const profile = profileRes.rows[0];

      // Generate Tokens
      const tokenPayload = { userId: user.id, email: user.email };
      const accessToken = signAccessToken(tokenPayload);
      const refreshToken = signRefreshToken(tokenPayload);

      // Store Refresh Token in DB
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);
      await client.query(
        `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, $3)`,
        [user.id, refreshToken, expiresAt]
      );

      await client.query('COMMIT');

      return {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          createdAt: user.created_at,
          ...profile,
        },
        tokens: {
          accessToken,
          refreshToken,
        },
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  static async login(data: LoginDTO) {
    const userRes = await query(
      `SELECT u.id, u.name, u.email, u.password_hash, u.created_at,
              p.xp, p.level, p.points, p.badges, p.avatar_url, p.bio
       FROM users u
       LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.email = $1`,
      [data.email.toLowerCase()]
    );

    if (userRes.rows.length === 0) {
      throw new AppError('Invalid email or password', 401);
    }

    const userRow = userRes.rows[0];
    const isPasswordValid = await comparePassword(data.password, userRow.password_hash);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401);
    }

    const tokenPayload = { userId: userRow.id, email: userRow.email };
    const accessToken = signAccessToken(tokenPayload);
    const refreshToken = signRefreshToken(tokenPayload);

    // Store Refresh Token
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);
    await query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [userRow.id, refreshToken, expiresAt]
    );

    return {
      user: {
        id: userRow.id,
        name: userRow.name,
        email: userRow.email,
        createdAt: userRow.created_at,
        xp: userRow.xp || 0,
        level: userRow.level || 1,
        points: userRow.points || 0,
        badges: userRow.badges || [],
        avatarUrl: userRow.avatar_url,
        bio: userRow.bio,
      },
      tokens: {
        accessToken,
        refreshToken,
      },
    };
  }

  static async refresh(refreshTokenStr: string) {
    let payload;
    try {
      payload = verifyRefreshToken(refreshTokenStr);
    } catch (err) {
      throw new AppError('Invalid or expired refresh token', 401);
    }

    const tokenRes = await query(
      `SELECT id, revoked, expires_at
       FROM refresh_tokens
       WHERE user_id = $1 AND token_hash = $2`,
      [payload.userId, refreshTokenStr]
    );

    if (tokenRes.rows.length === 0 || tokenRes.rows[0].revoked) {
      throw new AppError('Refresh token revoked or not found', 401);
    }

    if (new Date(tokenRes.rows[0].expires_at) < new Date()) {
      throw new AppError('Refresh token has expired', 401);
    }

    const userRes = await query('SELECT id, email FROM users WHERE id = $1', [payload.userId]);
    if (userRes.rows.length === 0) {
      throw new AppError('User not found', 401);
    }

    const newAccessToken = signAccessToken({
      userId: payload.userId,
      email: payload.email,
    });

    return {
      accessToken: newAccessToken,
    };
  }

  static async logout(userId: string, refreshTokenStr?: string) {
    if (refreshTokenStr) {
      await query(
        `UPDATE refresh_tokens
         SET revoked = TRUE
         WHERE user_id = $1 AND token_hash = $2`,
        [userId, refreshTokenStr]
      );
    } else {
      await query(
        `UPDATE refresh_tokens
         SET revoked = TRUE
         WHERE user_id = $1`,
        [userId]
      );
    }
    return true;
  }

  static async getMe(userId: string) {
    const res = await query(
      `SELECT u.id, u.name, u.email, u.created_at,
              p.xp, p.level, p.points, p.badges, p.avatar_url, p.bio
       FROM users u
       LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.id = $1`,
      [userId]
    );

    if (res.rows.length === 0) {
      throw new AppError('User not found', 404);
    }

    const row = res.rows[0];
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      createdAt: row.created_at,
      xp: row.xp || 0,
      level: row.level || 1,
      points: row.points || 0,
      badges: row.badges || [],
      avatarUrl: row.avatar_url,
      bio: row.bio,
    };
  }

  static async updateProfile(userId: string, data: { name?: string; avatarUrl?: string; bio?: string }) {
    const client = await getClient();
    try {
      await client.query('BEGIN');

      if (data.name) {
        await client.query('UPDATE users SET name = $1, updated_at = NOW() WHERE id = $2', [
          data.name,
          userId,
        ]);
      }

      const profileUpdates: string[] = [];
      const profileParams: any[] = [userId];
      let pIdx = 2;

      if (data.avatarUrl !== undefined) {
        profileUpdates.push(`avatar_url = $${pIdx++}`);
        profileParams.push(data.avatarUrl);
      }
      if (data.bio !== undefined) {
        profileUpdates.push(`bio = $${pIdx++}`);
        profileParams.push(data.bio);
      }

      if (profileUpdates.length > 0) {
        profileUpdates.push('updated_at = NOW()');
        await client.query(
          `UPDATE profiles SET ${profileUpdates.join(', ')} WHERE user_id = $1`,
          profileParams
        );
      }

      await client.query('COMMIT');
      return this.getMe(userId);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  static async changePassword(userId: string, currentPass: string, newPass: string) {
    const userRes = await query('SELECT password_hash FROM users WHERE id = $1', [userId]);
    if (userRes.rows.length === 0) {
      throw new AppError('User not found', 404);
    }

    const isValid = await comparePassword(currentPass, userRes.rows[0].password_hash);
    if (!isValid) {
      throw new AppError('Current password does not match', 400);
    }

    const newHash = await hashPassword(newPass);
    await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [
      newHash,
      userId,
    ]);

    // Revoke all existing refresh tokens for security
    await query('UPDATE refresh_tokens SET revoked = TRUE WHERE user_id = $1', [userId]);
    return true;
  }
}
