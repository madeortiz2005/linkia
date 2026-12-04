-- LINKIA - Esquema MySQL v2 (Hostinger). Importar en phpMyAdmin.
-- OJO: borra y recrea las tablas (usar solo cuando estan vacias).
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS eventos, productos, resets, perfiles, encuesta, usuarios;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE usuarios (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombres     VARCHAR(100) NOT NULL,
  apellidos   VARCHAR(100) NOT NULL,
  email       VARCHAR(190) NOT NULL UNIQUE,
  clave_hash  VARCHAR(255) NOT NULL,
  estado      ENUM('pendiente','activo') NOT NULL DEFAULT 'pendiente',
  token_verif VARCHAR(64) NULL,
  avatar      MEDIUMTEXT NULL,
  tema        VARCHAR(10) NOT NULL DEFAULT 'claro',
  notif       TEXT NULL,
  onboarded   TINYINT(1) NOT NULL DEFAULT 0,
  prefs       TEXT NULL,
  creado_en   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE resets (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id  INT UNSIGNED NOT NULL,
  token       VARCHAR(64) NOT NULL UNIQUE,
  expira      DATETIME NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE perfiles (
  usuario_id  INT UNSIGNED PRIMARY KEY,
  slug        VARCHAR(80) NOT NULL UNIQUE,
  borrador    LONGTEXT NOT NULL,
  publicado   LONGTEXT NULL,
  qr          TEXT NULL,
  actualizado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE productos (
  usuario_id  INT UNSIGNED NOT NULL,
  id          VARCHAR(30) NOT NULL,
  nombre      VARCHAR(150) NOT NULL,
  precio      DECIMAL(10,2) NOT NULL DEFAULT 0,
  descripcion TEXT NULL,
  img         MEDIUMTEXT NULL,
  activo      TINYINT(1) NOT NULL DEFAULT 1,
  orden       INT NOT NULL DEFAULT 0,
  PRIMARY KEY (usuario_id, id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE eventos (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id  INT UNSIGNED NOT NULL,
  tipo        VARCHAR(20) NOT NULL,
  dispositivo VARCHAR(20) NOT NULL DEFAULT 'movil',
  referencia  VARCHAR(190) NULL,
  fecha       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (usuario_id, fecha),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
