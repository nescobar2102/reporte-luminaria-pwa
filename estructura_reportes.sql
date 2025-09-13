
-- Crear la base de datos
CREATE DATABASE IF NOT EXISTS reportes_ciudadanos DEFAULT CHARACTER SET utf8mb4;
USE reportes_ciudadanos;

-- Tabla de tipos de incidente
CREATE TABLE IF NOT EXISTS incident_types (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  icono VARCHAR(100),
  color VARCHAR(20),
  descripcion TEXT
);

-- Insertar tipos de incidentes iniciales
INSERT INTO incident_types (nombre, icono, color, descripcion) VALUES
('Incendio', '🔥', 'red', 'Incendios visibles o sospecha de fuego'),
('Bache', '🚧', 'yellow', 'Huecos o baches en la vía pública'),
('Lámpara fundida', '💡', 'gray', 'Luminaria sin funcionamiento'),
('Basura acumulada', '🗑️', 'green', 'Montones de basura en vía pública'),
('Fuga de agua', '💧', 'blue', 'Fugas de agua visibles en la calle'),
('Corto eléctrico', '⚡', 'purple', 'Chispazos o fallos eléctricos'),
('Semáforo dañado', '🚦', 'orange', 'Semáforo sin funcionar o desincronizado'),
('Ruido excesivo', '🔊', 'indigo', 'Ruidos molestos fuera de horario'),
('Animal en peligro', '🐶', 'brown', 'Mascotas o fauna en riesgo'),
('Sospecha de delito', '🚨', 'rose', 'Actividad sospechosa o delictiva'),
('Choque de vehículos', '🚗', 'amber', 'Accidente automovilístico'),
('Árbol caído', '🌳', 'emerald', 'Árbol obstruyendo el paso');

-- Tabla de reportes ciudadanos
CREATE TABLE IF NOT EXISTS reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tipo_id INT,
  nombre VARCHAR(100),
  email VARCHAR(100),
  celular VARCHAR(20),
  descripcion TEXT,
  ubicacion_textual VARCHAR(255),
  latitud DECIMAL(10, 6),
  longitud DECIMAL(10, 6),
  estatus VARCHAR(50) DEFAULT 'Nuevo',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tipo_id) REFERENCES incident_types(id)
);

-- Tabla de estatus para los reportes
CREATE TABLE IF NOT EXISTS statuses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(50),
  color VARCHAR(20)
);

-- Insertar estatus base
INSERT INTO statuses (nombre, color) VALUES
('Nuevo', 'gray'),
('En revisión', 'yellow'),
('Resuelto', 'green');
