#!/usr/bin/env python3
"""Inspect or apply PR6's native PostgreSQL migration, without changing API credentials."""
import argparse
import getpass
import os
from pathlib import Path
import shutil
import subprocess
from urllib.parse import parse_qs, unquote, urlsplit

ROOT = Path(__file__).resolve().parent
MIGRATION = ROOT / 'migrations/20261230163200_pr6_native_roles_and_lead_status.sql'

# These checks are intentionally read-only. The SQL migration independently
# guards the database name, owner, initialized schema and expected constraint.
CHECK_SQL = """
SET TRANSACTION READ ONLY;
DO $guard$
BEGIN
  IF current_database() <> 'crm_tungsten' OR
     (SELECT pg_get_userbyid(datdba) FROM pg_database WHERE datname=current_database()) <> 'crm_tungsten_owner' OR
     to_regclass('private.native_sessions') IS NULL OR
     to_regclass('public.crm_contacts') IS NULL OR
     to_regclass('supabase_migrations.schema_migrations') IS NULL THEN
    RAISE EXCEPTION 'Expected initialized native CRM database not found';
  END IF;
END;
$guard$;
SET LOCAL ROLE crm_tungsten_owner;
SELECT current_database() AS database,
  EXISTS (SELECT FROM supabase_migrations.schema_migrations
    WHERE version = '20261230163200') AS pr6_native_recorded;
SELECT pg_get_constraintdef(oid) AS current_lead_status_constraint
FROM pg_constraint
WHERE conrelid = 'public.crm_contacts'::regclass
  AND conname = 'crm_contacts_lead_status_check';
SELECT p.proname AS function,
  position('''company_owner'', ''company_manager'', ''owner'', ''manager'', ''sales''' in p.prosrc) > 0
    AS accepts_five_company_roles
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'private'
  AND p.proname IN ('validate_crm_member_role_and_type',
                    'validate_crm_record_ownership',
                    'validate_crm_ownership_transfer')
ORDER BY p.proname;
SELECT position('''company_owner'', ''company_manager'', ''owner''' in p.prosrc) > 0
  AS company_owner_role_scoped_to_workspace
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'private' AND p.proname = 'is_crm_workspace_admin_or_owner';
SELECT column_name, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'crm_contacts'
  AND column_name IN ('phone_number','meeting_status')
ORDER BY column_name;
RESET ROLE;
"""

def connection():
    raw = os.environ.get('CRM_MIGRATION_DATABASE_URL') or getpass.getpass(
        'PostgreSQL migration admin URL (hidden; must end in /crm_tungsten): ')
    try:
        url = urlsplit(raw.strip())
        if (url.scheme not in ('postgresql', 'postgres') or not url.hostname
                or not url.username or not url.password
                or unquote(url.path) != '/crm_tungsten' or url.fragment):
            raise ValueError()
        port = url.port or 5432
        opts = parse_qs(url.query, keep_blank_values=True, strict_parsing=True)
        if set(opts) - {'sslmode'} or any(len(v) != 1 for v in opts.values()):
            raise ValueError()
        sslmode = opts.get('sslmode', ['prefer' if url.hostname in ('localhost', '127.0.0.1', '::1') else 'require'])[0]
        if sslmode not in ('disable', 'allow', 'prefer', 'require', 'verify-ca', 'verify-full'):
            raise ValueError()
        if url.hostname not in ('localhost', '127.0.0.1', '::1') and sslmode in ('disable', 'allow', 'prefer'):
            raise SystemExit('Remote migration requires sslmode=require, verify-ca or verify-full.')
        if unquote(url.username) in ('crm_tungsten_app', 'crm_tungsten_authenticated', 'crm_tungsten_service', 'crm_tungsten_anon'):
            raise SystemExit('Use the migration administrator, not the CRM runtime role.')
    except ValueError:
        raise SystemExit('Invalid admin URL. Use /crm_tungsten and optionally ?sslmode=require; retain the correct host and credentials.')
    env = {k: v for k, v in os.environ.items() if not k.startswith('PG') and k != 'CRM_MIGRATION_DATABASE_URL'}
    env.update(PGPASSWORD=unquote(url.password), PGCONNECT_TIMEOUT='15',
               PGSSLMODE=sslmode, PGAPPNAME='crm_pr6_native_migration')
    args = ['--host', url.hostname, '--port', str(port), '--username', unquote(url.username),
            '--dbname', 'crm_tungsten', '-X', '--no-password', '--set', 'ON_ERROR_STOP=1',
            '--single-transaction']
    return url.hostname, port, args, env


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument('--check', action='store_true', help='Read-only catalog and migration history inspection')
    action.add_argument('--apply', action='store_true', help='Apply DDL in one transaction after explicit confirmation')
    parser.add_argument('--psql', default='psql', help='Path to PostgreSQL psql client')
    args = parser.parse_args()
    binary = shutil.which(args.psql)
    if binary is None:
        raise SystemExit('Install the PostgreSQL client (psql) or specify --psql.')
    if not MIGRATION.is_file():
        raise SystemExit('Migration SQL file not found.')
    host, port, conn, env = connection()
    command = [binary, *conn]
    print(f'Target: {host}:{port}/crm_tungsten', flush=True)
    if args.apply:
        print('This will change database constraints and four workspace permission functions; it will not import or delete CRM records.')
        if input('After verifying a backup and the target, type APPLY crm_tungsten: ').strip() != 'APPLY crm_tungsten':
            raise SystemExit('Cancelled; no migration applied.')
        result = subprocess.run(command + ['--file', str(MIGRATION)], env=env)
        if result.returncode:
            raise SystemExit('Migration failed. Check the error above; psql requested a single transaction.')
        print('Migration committed; inspecting the resulting schema...', flush=True)
    result = subprocess.run(command + ['--command', CHECK_SQL], env=env)
    if result.returncode:
        if args.apply:
            raise SystemExit('Migration reported success but post-apply inspection failed. Verify before deploying.')
        raise SystemExit('Read-only inspection failed; database not changed.')


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        raise SystemExit('\nStopped. If apply was in progress, inspect with --check before retrying.')
