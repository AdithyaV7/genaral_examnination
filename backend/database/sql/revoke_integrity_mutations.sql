-- Run as MySQL root AFTER migrations in production-like environments.
-- Creates a limited app user and blocks UPDATE/DELETE on integrity tables via triggers
-- (triggers are also created by migration 2026_11_29_160001).

CREATE USER IF NOT EXISTS 'exam_app'@'localhost' IDENTIFIED BY 'CHANGE_ME';
GRANT SELECT, INSERT, UPDATE, DELETE ON exam_system.* TO 'exam_app'@'localhost';
REVOKE UPDATE, DELETE ON exam_system.audit_logs FROM 'exam_app'@'localhost';
REVOKE UPDATE, DELETE ON exam_system.mark_revisions FROM 'exam_app'@'localhost';
FLUSH PRIVILEGES;
