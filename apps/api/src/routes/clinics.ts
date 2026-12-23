import { Router } from 'express';
import { requireAuth } from '../middleware/require-auth.js';
import { createUserDatabaseClient, getDatabaseAdmin } from '../lib/database.js';
import { syncAllCrmClinics } from '../lib/clinic-sync.js';

export const clinicsRouter = Router();

clinicsRouter.get('/', requireAuth, async (_req, res) => {
  const auth = res.locals.auth;

  if (!auth) {
    res.status(401).json({
      error: {
        code: 'UNAUTHENTICATED',
        message: 'Authentication required',
      },
    });
    return;
  }

  const database = createUserDatabaseClient(auth.accessToken);

  // Automatically ensure CRM-added clinics are synced into public.clinics using admin client
  try {
    await syncAllCrmClinics(getDatabaseAdmin());
  } catch (syncErr) {
    console.error('[Clinics] syncAllCrmClinics error:', syncErr);
  }

  const { data, error } = await database
    .from('clinics')
    .select('id, name')
    .is('archived_at', null)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Failed to list clinics:', error.code);

    res.status(502).json({
      error: {
        code: 'CLINICS_FETCH_FAILED',
        message: 'Unable to load clinics',
      },
    });
    return;
  }

  const memberships = await database
    .from('clinic_memberships')
    .select('clinic_id, role')
    .eq('user_id', auth.userId)
    .eq('is_active', true);

  if (memberships.error) {
    res.status(502).json({ error: { code: 'CLINICS_FETCH_FAILED' } });
    return;
  }

  const roles = new Map(
    (memberships.data ?? []).map(item => [item.clinic_id, item.role]),
  );

  // Exclude legacy auto-generated "عيادة د. <specialty>" rows that aren't real clinics in crm_companies
  let filteredClinics = data ?? [];
  const autoPrefixed = filteredClinics.filter((c) => c.name?.startsWith('عيادة د. '));
  if (autoPrefixed.length > 0) {
    const admin = getDatabaseAdmin();
    const [{ data: crmComps }, { data: crmConts }] = await Promise.all([
      admin.from('crm_companies').select('company_name'),
      admin.from('crm_contacts').select('medical_specialty').not('medical_specialty', 'is', null),
    ]);
    const realCompanyNames = new Set((crmComps ?? []).map((x: any) => String(x.company_name || '').trim()));
    const specialtyNames = new Set((crmConts ?? []).map((x: any) => `عيادة د. ${String(x.medical_specialty || '').trim()}`));
    filteredClinics = filteredClinics.filter((c) => {
      if (!c.name?.startsWith('عيادة د. ')) return true;
      if (realCompanyNames.has(c.name.trim())) return true;
      return !specialtyNames.has(c.name.trim());
    });
  }

  res.status(200).json({
    data: filteredClinics.map(clinic => ({
      ...clinic,
      role: roles.get(clinic.id) ?? 'platform_admin',
    })),
  });
});
