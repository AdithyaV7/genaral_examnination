-- Application role used by Laravel (restricted DML on integrity tables applied after migrate).
-- Schema owner / migration role should be used separately in production.

GRANT CONNECT ON DATABASE exam_system TO exam_app;
