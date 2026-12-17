-- Run once as the database owner, after identifying the intended user's UUID.
-- psql variable target_user_id must be supplied explicitly. No automatic ADMIN signup.
WITH target AS (
  SELECT id FROM users WHERE id = :'target_user_id'::uuid
), granted AS (
  INSERT INTO user_roles (user_id, role_id)
  SELECT target.id, roles.id FROM target CROSS JOIN roles WHERE roles.name = 'ADMIN'
  ON CONFLICT (user_id, role_id) DO NOTHING RETURNING user_id
)
INSERT INTO moderation_audit_logs (actor_id, target_type, target_id, action, details)
SELECT user_id, 'USER', user_id::text, 'BOOTSTRAP_ADMIN',
  'Initial admin provisioned by database owner' FROM granted;
