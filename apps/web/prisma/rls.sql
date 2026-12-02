-- PostgreSQL Row-Level Security (RLS) for Defense-in-Depth Tenant Isolation
-- Apply after running Prisma migrations.

ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper: app.is_super_admin = 'true' OR tenant_id = app.current_tenant_id::uuid
CREATE POLICY tenant_isolation_tenants ON tenants
  USING (
    current_setting('app.is_super_admin', true) = 'true'
    OR id::text = current_setting('app.current_tenant_id', true)
  );

CREATE POLICY tenant_isolation_properties ON properties
  USING (
    current_setting('app.is_super_admin', true) = 'true'
    OR tenant_id::text = current_setting('app.current_tenant_id', true)
  );

CREATE POLICY tenant_isolation_tenant_memberships ON tenant_memberships
  USING (
    current_setting('app.is_super_admin', true) = 'true'
    OR tenant_id::text = current_setting('app.current_tenant_id', true)
  );

CREATE POLICY tenant_isolation_property_memberships ON property_memberships
  USING (
    current_setting('app.is_super_admin', true) = 'true'
    OR tenant_id::text = current_setting('app.current_tenant_id', true)
  );

CREATE POLICY tenant_isolation_tenant_subscriptions ON tenant_subscriptions
  USING (
    current_setting('app.is_super_admin', true) = 'true'
    OR tenant_id::text = current_setting('app.current_tenant_id', true)
  );

CREATE POLICY tenant_isolation_audit_logs ON audit_logs
  USING (
    current_setting('app.is_super_admin', true) = 'true'
    OR tenant_id::text = current_setting('app.current_tenant_id', true)
  );
