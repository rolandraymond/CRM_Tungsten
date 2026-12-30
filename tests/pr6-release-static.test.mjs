import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (name) => readFile(new URL('../' + name, import.meta.url), 'utf8');
const fn = (source, name) => {
  const start = source.indexOf('create or replace function private.' + name + '(');
  assert.ok(start >= 0, 'missing function ' + name);
  const end = source.indexOf('\n$$;', start);
  assert.ok(end > start, 'missing function terminator ' + name);
  return source.slice(start, end + 4);
};

test('existing and fresh native database definitions agree on PR6 role changes', async () => {
  const schema = await read('scripts/native-postgres.sql');
  const migration = await read('scripts/migrations/20261230163200_pr6_native_roles_and_lead_status.sql');
  for (const name of ['is_crm_workspace_admin_or_owner', 'validate_crm_record_ownership',
    'validate_crm_member_role_and_type', 'validate_crm_ownership_transfer']) {
    assert.equal(fn(schema, name), fn(migration, name), name);
  }
  assert.match(schema, /lead_status in \('جديد', 'قيد المتابعة', 'عقد', 'تم الفوز', 'عميل', 'خاسر'\)/);
  assert.match(migration, /CHECK \(lead_status IN \('جديد', 'قيد المتابعة', 'عقد', 'تم الفوز', 'عميل', 'خاسر'\)\)/);
  assert.match(migration, /ALTER COLUMN phone_number DROP NOT NULL/);
  assert.match(migration, /ALTER COLUMN meeting_status DROP DEFAULT/);
});

test('API startup no longer changes a lead status constraint; web uses server pagination', async () => {
  const routes = await read('apps/api/src/routes/crm.ts');
  const page = await read('apps/web/src/features/crm/pages/CrmContactsPage.tsx');
  assert.doesNotMatch(routes, /ensureLeadStatusConstraint/);
  assert.match(routes, /WITH scoped AS MATERIALIZED/);
  assert.match(routes, /LEFT JOIN LATERAL/);
  assert.match(routes, /normalizedPhones/);
  assert.doesNotMatch(routes, /cleanDigits\.slice\(-8\)/);
  assert.match(page, /offset: String\(page \* pageSize\)/);
  assert.match(page, /params\.set\('q', searchTerm\.trim\(\)\)/);
});
