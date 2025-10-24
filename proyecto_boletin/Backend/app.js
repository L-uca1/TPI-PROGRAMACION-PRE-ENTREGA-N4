
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const db = require('./db'); // Importamos la conexión a la BD

const app = express();
const saltRounds = 10;

// Middlewares
app.use(cors());
app.use(express.json());

// --- RUTAS DE LA API ---

app.get('/', (req, res) => {
    res.send('¡API del Boletín Digital está funcionando!');
});

app.post('/api/register', async (req, res) => {
    // Obtenemos todos los datos del formulario
    const { nombre_usuario, contraseña, email, nombre, apellido, dni } = req.body;

    // Validación más completa
    if (!nombre_usuario || !contraseña || !email || !nombre || !apellido || !dni) {
        return res.status(400).json({ message: 'Todos los campos son obligatorios.' });
    }

    try {
        const hashContraseña = await bcrypt.hash(contraseña, saltRounds);

        // PRIMERA CONSULTA: Insertar en la tabla 'usuarios'
        const sqlInsertUsuario = `INSERT INTO usuarios (nombre_usuario, contraseña, email, nombre, apellido, rol, estado)
                                  VALUES (?, ?, ?, ?, ?, 'estudiante', 'pendiente')`;
        const valuesUsuario = [nombre_usuario, hashContraseña, email, nombre, apellido];

        db.query(sqlInsertUsuario, valuesUsuario, (err, result) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({ message: 'El nombre de usuario o el email ya existen.' });
                }
                console.error('Error al registrar en la tabla usuarios:', err);
                return res.status(500).json({ message: 'Error interno del servidor.' });
            }

            // Si el usuario se insertó correctamente, obtenemos su nuevo ID
            const nuevoUsuarioId = result.insertId;

            // SEGUNDA CONSULTA: Insertar en la tabla 'alumnos'
            const sqlInsertAlumno = `INSERT INTO alumnos (DNI, nombre, apellido, id_usuario) 
                                      VALUES (?, ?, ?, ?)`;
            const valuesAlumno = [dni, nombre, apellido, nuevoUsuarioId];

            db.query(sqlInsertAlumno, valuesAlumno, (errAlumno, resultAlumno) => {
                if (errAlumno) {
                    // Si falla aquí, deberíamos borrar el usuario que acabamos de crear.
                    console.error('Error al registrar en la tabla alumnos:', errAlumno);
                    return res.status(500).json({ message: 'Error interno al crear el perfil del alumno.' });
                }

                // Si todo fue bien
                res.status(201).json({ message: 'Usuario registrado exitosamente. Pendiente de aprobación.' });
            });
        });
    } catch (error) {
        console.error('Error al hashear la contraseña:', error);
        res.status(500).json({ message: 'Error interno del servidor.' });
    }
});

// Endpoint para INICIAR SESIÓN
app.post('/api/login', (req, res) => {
    // Obtenemos los datos del cuerpo de la petición
    const { nombre_usuario, contraseña } = req.body;

    // Validación 
    if (!nombre_usuario || !contraseña) {
        return res.status(400).json({ message: 'Nombre de usuario y contraseña son obligatorios.' });
    }

    // 1. Buscar al usuario en la base de datos por su nombre_usuario
    const sql = 'SELECT u.*, a.DNI FROM usuarios u LEFT JOIN alumnos a ON u.ID = a.id_usuario WHERE u.nombre_usuario = ?';
    db.query(sql, [nombre_usuario], async (err, results) => {
        if (err) {
            console.error('Error al buscar el usuario:', err);
            return res.status(500).json({ message: 'Error interno del servidor.' });
        }

        // 2. Verificar si el usuario existe
        if (results.length === 0) {
            // ¡Importante! Usamos un mensaje por seguridad
            return res.status(401).json({ message: 'Credenciales inválidas.' });
        }

        const usuario = results[0];

        // 3. Verificar si la cuenta está 'aprobada'
        if (usuario.estado !== 'aprobado') {
            return res.status(403).json({ message: 'Tu cuenta está pendiente de aprobación o ha sido bloqueada.' });
        }

        try {
            // 4. Comparar la contraseña enviada con el hash guardado
            const match = await bcrypt.compare(contraseña, usuario.contraseña);

            if (match) {
                // ¡Contraseña correcta!
                // Por ahora, solo enviamos un mensaje de éxito y los datos del usuario.
                res.status(200).json({
                    message: 'Inicio de sesión exitoso.',
                    usuario: {
                        id: usuario.ID,
                        nombre_usuario: usuario.nombre_usuario,
                        nombre_completo: `${usuario.nombre} ${usuario.apellido}`,
                        rol: usuario.rol,
                        dni: usuario.DNI
                    }
                });
            } else {
                // Contraseña incorrecta
                res.status(401).json({ message: 'Credenciales inválidas.' });
            }
        } catch (error) {
            console.error('Error al comparar contraseñas:', error);
            res.status(500).json({ message: 'Error interno del servidor.' });
        }
    });
});

// --- ENDPOINTS PARA ADMINISTRACIÓN ---

// Endpoint para OBTENER TODOS LOS USUARIOS (para la vista del Admin)
app.get('/api/users', (req, res) => {
    // ¡Importante! NUNCA seleccionamos la columna de la contraseña.
    const sql = 'SELECT ID, nombre_usuario, email, nombre, apellido, rol, estado FROM usuarios';

    db.query(sql, (err, results) => {
        if (err) {
            console.error('Error al obtener la lista de usuarios:', err);
            return res.status(500).json({ message: 'Error interno del servidor.' });
        }

        // Si la consulta es exitosa, enviamos la lista de usuarios
        res.status(200).json(results);
    });
});

// Endpoint para BUSCAR un usuario por DNI
app.get('/api/users/search/dni/:dni', (req, res) => {
    const { dni } = req.params;

    const sql = `
        SELECT u.ID, u.nombre_usuario, u.email, u.nombre, u.apellido, u.rol, u.estado
        FROM usuarios u
        JOIN alumnos a ON u.ID = a.id_usuario
        WHERE a.DNI = ?
    `;

    db.query(sql, [dni], (err, results) => {
        if (err) {
            console.error('Error al buscar usuario por DNI:', err);
            return res.status(500).json({ message: 'Error interno del servidor.' });
        }
        res.status(200).json(results); // Devuelve un array (con 0 o 1 resultado)
    });
});

// Endpoint para ACTUALIZAR EL ESTADO de un usuario (aprobar, bloquear, etc.)
app.put('/api/users/:id/estado', (req, res) => {
    const { id } = req.params; // Obtenemos el ID del usuario de la URL
    const { nuevoEstado } = req.body; // Obtenemos el nuevo estado del cuerpo de la petición

    // Validación: nos aseguramos de que el nuevo estado sea uno de los permitidos
    const estadosPermitidos = ['aprobado', 'pendiente', 'bloqueado'];
    if (!nuevoEstado || !estadosPermitidos.includes(nuevoEstado)) {
        return res.status(400).json({ message: 'El estado proporcionado no es válido.' });
    }

    const sql = 'UPDATE usuarios SET estado = ? WHERE ID = ?';
    const values = [nuevoEstado, id];

    db.query(sql, values, (err, result) => {
        if (err) {
            console.error('Error al actualizar el estado del usuario:', err);
            return res.status(500).json({ message: 'Error interno del servidor.' });
        }

        // Verificamos si se actualizó alguna fila. Si no, el usuario no existía.
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }

        res.status(200).json({ message: `Estado del usuario ${id} actualizado a "${nuevoEstado}"` });
    });
});

// Endpoint para EDITAR la información completa de un usuario (cuenta + perfil de alumno)
app.put('/api/users/:id', (req, res) => {
    const { id } = req.params; // El ID del usuario a editar
    const { nombre_usuario, email, nombre, apellido, rol, id_curso, dni } = req.body; // Los nuevos datos

    // Validación
    if (!nombre_usuario || !email || !nombre || !apellido || !rol) {
        return res.status(400).json({ message: 'Los campos de usuario son obligatorios.' });
    }

    // PRIMERA CONSULTA: Actualizar la tabla 'usuarios'
    const sqlUpdateUsuario = `UPDATE usuarios SET nombre_usuario = ?, email = ?, nombre = ?, apellido = ?, rol = ? WHERE ID = ?`;
    const valuesUsuario = [nombre_usuario, email, nombre, apellido, rol, id];

    db.query(sqlUpdateUsuario, valuesUsuario, (err, result) => {
        if (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({ message: 'El nombre de usuario o el email ya pertenecen a otra cuenta.' });
            }
            console.error('Error al actualizar la tabla usuarios:', err);
            return res.status(500).json({ message: 'Error interno del servidor.' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }

        // Si el usuario es un estudiante y se envió un curso, actualizamos la tabla 'alumnos'
        if (rol === 'estudiante' && id_curso !== undefined) {
            // SEGUNDA CONSULTA (anidada): Actualizar la tabla 'alumnos'
            const sqlUpdateAlumno = 'UPDATE alumnos SET id_curso = ? WHERE id_usuario = ?';
            db.query(sqlUpdateAlumno, [id_curso, id], (errAlumno, resultAlumno) => {
                if (errAlumno) {
                    console.error('Error al actualizar la tabla alumnos:', errAlumno);
                    // No devolvemos un error fatal, ya que el usuario principal sí se actualizó.
                    // Podríamos registrar el error o intentar revertir el cambio anterior (transacción).
                }
                // Continuamos para enviar la respuesta de éxito general.
            });
        }

        // Si todo fue bien, enviamos respuesta de éxito.
        res.status(200).json({ message: `Usuario #${id} actualizado exitosamente.` });
    });
});

// Endpoint para ELIMINAR un usuario
app.delete('/api/users/:id', (req, res) => {
    const { id } = req.params; // Obtenemos el ID del usuario de la URL

    const sql = 'DELETE FROM usuarios WHERE ID = ?';

    db.query(sql, [id], (err, result) => {
        if (err) {
            console.error('Error al eliminar el usuario:', err);
            return res.status(500).json({ message: 'Error interno del servidor.' });
        }

        // Verificamos si se eliminó alguna fila. Si no, el usuario no existía.
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }

        // Si la eliminación fue exitosa, enviamos una confirmación.
        res.status(200).json({ message: `Usuario #${id} eliminado exitosamente.` });
    });
});

// Endpoint para OBTENER TODOS LOS CURSOS
app.get('/api/cursos', (req, res) => {
    const sql = 'SELECT * FROM cursos ORDER BY año, division';
    db.query(sql, (err, results) => {
        if (err) {
            console.error('Error al obtener la lista de cursos:', err);
            return res.status(500).json({ message: 'Error interno del servidor.' });
        }
        res.status(200).json(results);
    });
});

// Endpoint para OBTENER TODAS LAS MATERIAS
app.get('/api/materias', (req, res) => {
    const sql = 'SELECT * FROM materias ORDER BY nombre';
    db.query(sql, (err, results) => {
        if (err) {
            console.error('Error al obtener la lista de materias:', err);
            return res.status(500).json({ message: 'Error interno del servidor.' });
        }
        res.status(200).json(results);
    });
});

// Endpoint para OBTENER ALUMNOS Y SUS NOTAS por curso y materia
app.get('/api/notas/curso/:id_curso/materia/:id_materia', (req, res) => {
    const { id_curso, id_materia } = req.params;

    // Esta consulta SQL utiliza LEFT JOIN para asegurar
    // que todos los alumnos del curso aparezcan, incluso si no tienen notas.
    // Utiliza MAX(CASE...) para pivotar las filas de notas en columnas.
    const sql = `
        SELECT
            a.DNI,
            a.nombre,
            a.apellido,
            MAX(CASE WHEN n.periodo = '1c_informe1' THEN n.nota_numerica END) AS c1_informe1,
            MAX(CASE WHEN n.periodo = '1c_informe2' THEN n.nota_numerica END) AS c1_informe2,
            MAX(CASE WHEN n.periodo = '1c_nota_cuat' THEN n.nota_numerica END) AS c1_nota_cuat,
            MAX(CASE WHEN n.periodo = '2c_informe1' THEN n.nota_numerica END) AS c2_informe1,
            MAX(CASE WHEN n.periodo = '2c_informe2' THEN n.nota_numerica END) AS c2_informe2,
            MAX(CASE WHEN n.periodo = '2c_nota_cuat' THEN n.nota_numerica END) AS c2_nota_cuat,
            MAX(CASE WHEN n.periodo = 'final_anual' THEN n.nota_numerica END) AS nota_final_anual
        FROM
            alumnos a
        LEFT JOIN
            notas n ON a.DNI = n.DNI_alumno AND n.id_materia = ?
        WHERE
            a.id_curso = ?
        GROUP BY
            a.DNI, a.nombre, a.apellido
        ORDER BY
            a.apellido, a.nombre;
    `;

    const values = [id_materia, id_curso];

    db.query(sql, values, (err, results) => {
        if (err) {
            console.error('Error al obtener alumnos y notas:', err);
            return res.status(500).json({ message: 'Error interno del servidor.' });
        }
        res.status(200).json(results);
    });
});

// Endpoint para GUARDAR O ACTUALIZAR notas en lote
app.post('/api/notas', (req, res) => {
    // Esperamos recibir un array de notas en el cuerpo de la petición
    const notas = req.body.notas;
    const id_materia = req.body.id_materia;
    const id_personal_carga = req.body.id_personal_carga; //Necesitamos saber quién carga

    if (!Array.isArray(notas) || notas.length === 0 || !id_materia || !id_personal_carga) {
        return res.status(400).json({ message: 'Datos inválidos. Se requiere un array de notas, id_materia y id_personal_carga.' });
    }

    // Usaremos la sintaxis INSERT ... ON DUPLICATE KEY UPDATE.
    // Esto insertará una nueva fila. Si la fila ya existe (según nuestro índice UNIQUE),
    // en lugar de dar error, actualizará la columna 'nota_numerica'.
    const sql = `
        INSERT INTO notas (DNI_alumno, id_materia, periodo, nota_numerica, id_personal_carga) 
        VALUES ? 
        ON DUPLICATE KEY UPDATE nota_numerica = VALUES(nota_numerica), id_personal_carga = VALUES(id_personal_carga);
    `;

    // Preparamos los datos para que coincidan con el formato que espera VALUES ?
    const values = notas.map(nota => [
        nota.DNI_alumno,
        id_materia,
        nota.periodo,
        nota.nota_numerica,
        id_personal_carga
    ]);

    db.query(sql, [values], (err, result) => {
        if (err) {
            console.error('Error al guardar las notas:', err);
            return res.status(500).json({ message: 'Error interno del servidor al guardar las notas.' });
        }
        res.status(200).json({ message: 'Notas guardadas exitosamente.' });
    });
});

// Endpoint para OBTENER EL PERFIL Y LAS NOTAS de un alumno específico
app.get('/api/alumnos/:dni/notas', (req, res) => {
    const { dni } = req.params;

    // Haremos dos consultas: una para el perfil y otra para las notas.
    const sqlPerfil = `
        SELECT a.nombre, a.apellido, c.nombre_curso 
        FROM alumnos a 
        JOIN cursos c ON a.id_curso = c.ID 
        WHERE a.DNI = ?;
    `;

    const sqlNotas = `
        SELECT m.nombre AS materia_nombre, n.periodo, n.nota_numerica
        FROM notas n
        JOIN materias m ON n.id_materia = m.ID
        WHERE n.DNI_alumno = ?
        ORDER BY m.nombre, n.periodo;
    `;

    // Ejecutamos la primera consulta para el perfil
    db.query(sqlPerfil, [dni], (errPerfil, resPerfil) => {
        if (errPerfil || resPerfil.length === 0) {
            console.error('Error al obtener el perfil del alumno:', errPerfil);
            return res.status(500).json({ message: 'Error al obtener datos del alumno.' });
        }

        const perfil = resPerfil[0];

        // Ejecutamos la segunda consulta para las notas
        db.query(sqlNotas, [dni], (errNotas, resNotas) => {
            if (errNotas) {
                console.error('Error al obtener las notas del alumno:', errNotas);
                return res.status(500).json({ message: 'Error al obtener calificaciones.' });
            }

            // Combinamos todo en una sola respuesta JSON
            res.status(200).json({
                perfil: perfil,
                notas: resNotas
            });
        });
    });
});

// Endpoint para OBTENER UN USUARIO por su ID (con datos de alumno si existe)
app.get('/api/users/:id', (req, res) => {
    const { id } = req.params;

    // Consulta con LEFT JOIN para traer también los datos de la tabla 'alumnos'
    const sql = `
        SELECT u.ID, u.nombre_usuario, u.email, u.nombre, u.apellido, u.rol, u.estado, a.DNI, a.id_curso
        FROM usuarios u
        LEFT JOIN alumnos a ON u.ID = a.id_usuario
        WHERE u.ID = ?
    `;

    db.query(sql, [id], (err, results) => {
        if (err) {
            console.error('Error al obtener el usuario:', err);
            return res.status(500).json({ message: 'Error interno del servidor.' });
        }
        if (results.length === 0) {
            return res.status(404).json({ message: 'Usuario no encontrado.' });
        }
        res.status(200).json(results[0]);
    });
});

// Exportamos la app para que server.js pueda usarla
module.exports = app;