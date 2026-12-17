-- Apply as the migration/database owner in the selected S3T database.
-- Create s3t_app as a LOGIN role separately; never use the owner at runtime.
GRANT USAGE ON SCHEMA public TO s3t_app;
GRANT SELECT, INSERT, UPDATE ON TABLE users TO s3t_app;
GRANT SELECT ON TABLE roles TO s3t_app;
GRANT SELECT, INSERT ON TABLE user_roles TO s3t_app;
REVOKE ALL ON TABLE moderation_audit_logs FROM PUBLIC, s3t_app;
GRANT SELECT, INSERT ON TABLE moderation_audit_logs TO s3t_app;
