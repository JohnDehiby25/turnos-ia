-- V5 (Registro + Gmail): los usuarios pueden entrar con Google (correo único);
-- un usuario pertenece a un admin. La contraseña pasa a ser opcional
-- (cuentas solo-Google no tienen contraseña local).

ALTER TABLE app_user ADD COLUMN email VARCHAR(254) UNIQUE;
ALTER TABLE app_user ADD COLUMN display_name VARCHAR(120);
ALTER TABLE app_user ADD COLUMN admin_id BIGINT REFERENCES app_user(id) ON DELETE CASCADE;
ALTER TABLE app_user ALTER COLUMN password_hash DROP NOT NULL;

ALTER TABLE app_user DROP CONSTRAINT app_user_role_check;
ALTER TABLE app_user ADD CONSTRAINT app_user_role_check CHECK (role IN ('ADMIN', 'USER'));
ALTER TABLE app_user ADD CONSTRAINT app_user_role_admin_check
    CHECK ((role = 'ADMIN' AND admin_id IS NULL) OR (role = 'USER' AND admin_id IS NOT NULL));
