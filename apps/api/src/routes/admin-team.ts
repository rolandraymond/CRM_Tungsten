import { Router } from 'express';
import { z } from 'zod';
import { createUserDatabaseClient, getDatabaseAdmin } from '../lib/database.js';
import { runAsService } from '../lib/postgres.js';
import { syncAllCrmClinics } from '../lib/clinic-sync.js';

// Mounted inside adminRouter, after its authentication/admin checks.
export const adminTeamRouter = Router();

adminTeamRouter.get('/', async (_req, res) => {
  try {
    const client = createUserDatabaseClient(res.locals.auth!.accessToken);
    await syncAllCrmClinics(client);

    const { data, error } = await client.rpc('crm_team_directory');

    if (error) {
      res.status(error.code === '42501' ? 403 : 502).json({
        error: { code: 'TEAM_LOAD_FAILED' },
      });
      return;
    }

    res.json({ data });
  } catch {
    res.status(502).json({
      error: { code: 'TEAM_LOAD_FAILED' },
    });
  }
});

const accountSchema = z.strictObject({
  full_name: z.string().trim().min(1).max(200),
  email: z.email().trim().toLowerCase(),
  password: z.string().min(12).max(128),
});

adminTeamRouter.post('/users', async (req, res) => {
  const parsed = accountSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR' },
    });
    return;
  }

  try {
    const admin = getDatabaseAdmin();

    const { data, error } = await admin.auth.admin.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      email_confirm: true,
      user_metadata: {
        full_name: parsed.data.full_name,
      },
    });

    if (error || !data.user) {
      const duplicate = [
        'email_exists',
        'user_already_exists',
      ].includes(error?.code ?? '');

      res.status(duplicate ? 409 : 502).json({
        error: {
          code: duplicate ? 'USER_EXISTS' : 'USER_CREATE_FAILED',
        },
      });
      return;
    }

    res.status(201).json({
      data: { id: data.user.id },
    });
  } catch {
    res.status(502).json({
      error: { code: 'USER_CREATE_FAILED' },
    });
  }
});

const membershipSchema = z.strictObject({
  clinic_id: z.uuid(),
  user_id: z.uuid(),

  role: z.enum([
    'moderator',
    'agency_follow_up',
    'clinic_customer_service',
    'doctor',
    'clinic_manager',
  ]),

  is_active: z.boolean(),
});

adminTeamRouter.put('/membership', async (req, res) => {
  const parsed = membershipSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({
      error: { code: 'VALIDATION_ERROR' },
    });
    return;
  }

  try {
    const { data: input } = parsed;

    const { error } = await createUserDatabaseClient(
      res.locals.auth!.accessToken,
    ).rpc('crm_set_membership', {
      p_clinic_id: input.clinic_id,
      p_user_id: input.user_id,
      p_role: input.role,
      p_active: input.is_active,
    });

    if (error) {
      const status =
        error.code === '42501'
          ? 403
          : error.code === '22023'
            ? 400
            : 502;

      res.status(status).json({
        error: { code: 'MEMBERSHIP_SAVE_FAILED' },
      });
      return;
    }

    res.json({
      data: { saved: true },
    });
  } catch {
    res.status(502).json({
      error: { code: 'MEMBERSHIP_SAVE_FAILED' },
    });
  }
});

const userIdParamSchema = z.uuid();

adminTeamRouter.delete('/users/:userId', async (req, res) => {
  const parsedId = userIdParamSchema.safeParse(req.params.userId);
  if (!parsedId.success) {
    res.status(400).json({ error: { code: 'VALIDATION_ERROR' } });
    return;
  }

  const targetUserId = parsedId.data;
  const actorId = res.locals.auth!.userId;

  if (targetUserId === actorId) {
    res.status(400).json({ error: { code: 'CANNOT_DELETE_SELF' } });
    return;
  }

  try {
    const result = await runAsService(async (client) => {
      const ownerCheck = await client.query(
        `SELECT EXISTS(SELECT 1 FROM private.platform_admins WHERE user_id = $1)
             OR EXISTS(SELECT 1 FROM public.crm_workspace_members WHERE user_id = $1 AND is_active AND role = 'owner') AS is_owner`,
        [actorId],
      );
      if (!ownerCheck.rows[0]?.is_owner) {
        return { status: 403 as const, code: 'FORBIDDEN' };
      }

      const targetAdminCheck = await client.query(
        `SELECT EXISTS(SELECT 1 FROM private.platform_admins WHERE user_id = $1) AS is_platform_admin`,
        [targetUserId],
      );
      if (targetAdminCheck.rows[0]?.is_platform_admin) {
        return { status: 403 as const, code: 'FORBIDDEN' };
      }

      await client.query('DELETE FROM public.clinic_memberships WHERE user_id = $1', [targetUserId]);

      // If the user is part of the internal Tungsten CRM team, only remove their clinic access
      // and keep their CRM account and internal team membership intact.
      const crmMemberCheck = await client.query(
        `SELECT EXISTS(
           SELECT 1
             FROM public.crm_workspace_members m
             JOIN public.crm_workspaces w ON w.id = m.workspace_id
            WHERE m.user_id = $1
              AND w.workspace_type = 'tungsten_internal'
         ) AS in_internal_team`,
        [targetUserId],
      );
      if (crmMemberCheck.rows[0]?.in_internal_team) {
        return { status: 200 as const, code: 'CLINIC_ACCESS_REMOVED' };
      }

      await client.query('DELETE FROM public.crm_workspace_members WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM private.native_sessions WHERE user_id = $1', [targetUserId]);
      await client.query('DELETE FROM public.profiles WHERE id = $1', [targetUserId]);

      try {
        await client.query('SAVEPOINT sp_delete_auth_user');
        await client.query('DELETE FROM auth.users WHERE id = $1', [targetUserId]);
        await client.query('RELEASE SAVEPOINT sp_delete_auth_user');
      } catch {
        await client.query('ROLLBACK TO SAVEPOINT sp_delete_auth_user');
        await client.query(
          `UPDATE auth.users
              SET deleted_at = now(),
                  banned_until = 'infinity',
                  email = concat(coalesce(email, id::text), '.deleted.', extract(epoch from now())::bigint)
            WHERE id = $1 AND deleted_at IS NULL`,
          [targetUserId],
        );
      }

      return { status: 200 as const, code: 'OK' };
    });

    if (result.status !== 200) {
      res.status(result.status).json({ error: { code: result.code } });
      return;
    }

    res.json({ data: { deleted: true } });
  } catch {
    res.status(502).json({ error: { code: 'USER_DELETE_FAILED' } });
  }
});