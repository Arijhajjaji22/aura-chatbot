-- ✅ Après (syntaxe PostgreSQL + sécurisé)
INSERT INTO ROLES (id, name, created_date, last_modified_date, created_by, last_modified_by) 
VALUES (gen_random_uuid(), 'ROLE_USER', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'system', 'system')
ON CONFLICT DO NOTHING;

INSERT INTO ROLES (id, name, created_date, last_modified_date, created_by, last_modified_by) 
VALUES (gen_random_uuid(), 'ROLE_ADMIN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'system', 'system')
ON CONFLICT DO NOTHING;