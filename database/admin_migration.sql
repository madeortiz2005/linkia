-- LINKIA - Migración para Panel Administrativo
-- Ejecutar en phpMyAdmin sobre u904276677_linkiaecdb (no borra datos existentes).
SET NAMES utf8mb4;

ALTER TABLE usuarios
  MODIFY COLUMN estado ENUM('pendiente','activo','suspendido') NOT NULL DEFAULT 'pendiente',
  ADD COLUMN IF NOT EXISTS rol ENUM('user','admin') NOT NULL DEFAULT 'user' AFTER estado,
  ADD COLUMN IF NOT EXISTS plan VARCHAR(30) NOT NULL DEFAULT 'gratis' AFTER rol,
  ADD COLUMN IF NOT EXISTS pago_estado ENUM('gratis','pendiente','pagado') NOT NULL DEFAULT 'gratis' AFTER plan,
  ADD COLUMN IF NOT EXISTS pago_monto DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER pago_estado,
  ADD COLUMN IF NOT EXISTS motivo_suspension VARCHAR(255) NULL AFTER pago_monto;

-- Asignar rol administrador a la cuenta principal
UPDATE usuarios SET rol = 'admin', estado = 'activo' WHERE email = 'madeortiz2005@gmail.com';

-- Configuración global del sitio (personalización dinámica de index.html)
CREATE TABLE IF NOT EXISTS sitio_config (
  clave       VARCHAR(50) PRIMARY KEY,
  valor       LONGTEXT NOT NULL,
  actualizado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO sitio_config (clave, valor) VALUES
('landing', '{"font":"Moderna","theme":"normal","bannerText":"","showBanner":false}');
