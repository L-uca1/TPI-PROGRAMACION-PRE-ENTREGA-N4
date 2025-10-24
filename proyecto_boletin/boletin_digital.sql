-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 25-10-2025 a las 00:49:45
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `boletin_digital`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `alumnos`
--

CREATE TABLE `alumnos` (
  `DNI` varchar(15) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `apellido` varchar(100) NOT NULL,
  `id_curso` int(11) DEFAULT NULL,
  `id_usuario` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `alumnos`
--

INSERT INTO `alumnos` (`DNI`, `nombre`, `apellido`, `id_curso`, `id_usuario`) VALUES
('12345678', 'jose', 'garcia', NULL, 4),
('123456789', 'test', 'prueba', 1, 2),
('47927333', 'Luca', 'Ernaga', NULL, 1),
('9876421', 'pruevba', 'test', 1, 5);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `cursos`
--

CREATE TABLE `cursos` (
  `ID` int(11) NOT NULL,
  `nombre_curso` varchar(100) NOT NULL,
  `año` int(11) DEFAULT NULL,
  `division` varchar(10) DEFAULT NULL,
  `turno` enum('Mañana','Tarde','Vespertino') DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `cursos`
--

INSERT INTO `cursos` (`ID`, `nombre_curso`, `año`, `division`, `turno`) VALUES
(1, '7mo 1ra', 7, '1ra', 'Mañana'),
(2, '7mo 2da', 7, '2da', 'Tarde'),
(3, '7mo 3ra', 7, '3ra', 'Tarde');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `materias`
--

CREATE TABLE `materias` (
  `ID` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `codigo_materia` varchar(20) DEFAULT NULL,
  `año_cursado` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `materias`
--

INSERT INTO `materias` (`ID`, `nombre`, `codigo_materia`, `año_cursado`) VALUES
(1, 'Matemática', 'MAT-07', 7),
(2, 'Inglés Técnico', 'ING-07', 7),
(3, 'Marco Jurídico', 'JUR-07', 7),
(4, 'Asistencia II', 'ASI-07', 7),
(5, 'Hardware IV', 'HDW-07', 7),
(6, 'Prácticas Profesionalizantes II', 'PP-07', 7),
(7, 'Programación IV', 'PROG-07', 7),
(8, 'Redes III', 'RED-07', 7);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `notas`
--

CREATE TABLE `notas` (
  `ID` int(11) NOT NULL,
  `DNI_alumno` varchar(15) NOT NULL,
  `id_materia` int(11) NOT NULL,
  `id_personal_carga` int(11) DEFAULT NULL,
  `periodo` varchar(50) NOT NULL,
  `nota_numerica` decimal(4,2) DEFAULT NULL,
  `fecha_carga` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `notas`
--

INSERT INTO `notas` (`ID`, `DNI_alumno`, `id_materia`, `id_personal_carga`, `periodo`, `nota_numerica`, `fecha_carga`) VALUES
(1, '123456789', 7, 4, '1c_informe1', 1.00, '2025-10-14 18:55:06'),
(2, '123456789', 7, 4, '1c_informe2', 2.00, '2025-10-14 18:55:06'),
(3, '123456789', 7, 4, '2c_informe1', 3.00, '2025-10-14 18:55:06'),
(4, '123456789', 7, 4, '2c_informe2', 4.00, '2025-10-14 18:55:06');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `usuarios`
--

CREATE TABLE `usuarios` (
  `ID` int(11) NOT NULL,
  `nombre_usuario` varchar(100) NOT NULL,
  `contraseña` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `nombre` varchar(100) DEFAULT NULL,
  `apellido` varchar(100) DEFAULT NULL,
  `rol` enum('estudiante','dpto_alumnado','admin') NOT NULL,
  `estado` enum('pendiente','aprobado','bloqueado') NOT NULL DEFAULT 'pendiente'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `usuarios`
--

INSERT INTO `usuarios` (`ID`, `nombre_usuario`, `contraseña`, `email`, `nombre`, `apellido`, `rol`, `estado`) VALUES
(1, 'lernaga', '$2b$10$3xcRJSZ38PYetOv5fUVY2uuUYCBq7JysQ8v4gbKgUMA0cx2MtZ79m', 'ernagaluca2@gmail.com', 'Luca', 'Ernaga', 'admin', 'aprobado'),
(2, 'test', '$2b$10$YBWVKleDZSW3eXS/uFUt6e1PdyjNfH72NXyU4i7U/7xuiDtfOR75S', 'test@gmail.com', 'test', 'prueba', 'estudiante', 'aprobado'),
(4, 'dpto_alumnado', '$2b$10$zkiqqo8RiCZOqxDWKljN4e1hWf1ExWlKwj8XNh48S87jlVTJNsuqm', 'alumnado@gmail.com', 'jose', 'garcia', 'dpto_alumnado', 'aprobado'),
(5, 'prueba', '$2b$10$UXYI8Vi3udXEmCimlOrPr./y4qn5.elx4A2l2KitQgGSV9eTpst/e', 'test2@gmail.com', 'pruevba', 'test', 'estudiante', 'aprobado');

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `alumnos`
--
ALTER TABLE `alumnos`
  ADD PRIMARY KEY (`DNI`),
  ADD UNIQUE KEY `id_usuario` (`id_usuario`),
  ADD KEY `id_curso` (`id_curso`);

--
-- Indices de la tabla `cursos`
--
ALTER TABLE `cursos`
  ADD PRIMARY KEY (`ID`);

--
-- Indices de la tabla `materias`
--
ALTER TABLE `materias`
  ADD PRIMARY KEY (`ID`),
  ADD UNIQUE KEY `codigo_materia` (`codigo_materia`);

--
-- Indices de la tabla `notas`
--
ALTER TABLE `notas`
  ADD PRIMARY KEY (`ID`),
  ADD UNIQUE KEY `idx_alumno_materia_periodo` (`DNI_alumno`,`id_materia`,`periodo`),
  ADD KEY `id_materia` (`id_materia`),
  ADD KEY `id_personal_carga` (`id_personal_carga`);

--
-- Indices de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  ADD PRIMARY KEY (`ID`),
  ADD UNIQUE KEY `nombre_usuario` (`nombre_usuario`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `cursos`
--
ALTER TABLE `cursos`
  MODIFY `ID` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de la tabla `materias`
--
ALTER TABLE `materias`
  MODIFY `ID` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT de la tabla `notas`
--
ALTER TABLE `notas`
  MODIFY `ID` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  MODIFY `ID` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `alumnos`
--
ALTER TABLE `alumnos`
  ADD CONSTRAINT `alumnos_ibfk_1` FOREIGN KEY (`id_curso`) REFERENCES `cursos` (`ID`) ON DELETE SET NULL,
  ADD CONSTRAINT `alumnos_ibfk_2` FOREIGN KEY (`id_usuario`) REFERENCES `usuarios` (`ID`) ON DELETE CASCADE;

--
-- Filtros para la tabla `notas`
--
ALTER TABLE `notas`
  ADD CONSTRAINT `notas_ibfk_1` FOREIGN KEY (`DNI_alumno`) REFERENCES `alumnos` (`DNI`) ON DELETE CASCADE,
  ADD CONSTRAINT `notas_ibfk_2` FOREIGN KEY (`id_materia`) REFERENCES `materias` (`ID`) ON DELETE CASCADE,
  ADD CONSTRAINT `notas_ibfk_3` FOREIGN KEY (`id_personal_carga`) REFERENCES `usuarios` (`ID`) ON DELETE SET NULL;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
