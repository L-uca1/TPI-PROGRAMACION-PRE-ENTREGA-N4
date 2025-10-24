document.addEventListener('DOMContentLoaded', () => {

    const API_URL = 'http://localhost:5000/api';

    // --- REFERENCIAS A LOS ELEMENTOS DEL DOM ---
    const welcomeMsg = document.getElementById('welcome-message');
    const cursoSelect = document.getElementById('curso-select');
    const materiaSelect = document.getElementById('materia-select');
    const filterForm = document.getElementById('filter-form');
    const gradesTbody = document.getElementById('grades-tbody');
    const gradesForm = document.getElementById('grades-form');

    // --- CARGAR PERFIL DEL USUARIO LOGUEADO ---
    async function cargarPerfilUsuario() {
        // Obtenemos el usuario logueado desde localStorage
        const usuarioLogueado = JSON.parse(localStorage.getItem('usuarioLogueado'));

        // Verificamos que el usuario exista y tenga un ID
        if (usuarioLogueado && usuarioLogueado.id) {
            try {
                // Hacemos la llamada a la API usando el ID del usuario REAL
                const res = await fetch(`${API_URL}/users/${usuarioLogueado.id}`);
                if (!res.ok) throw new Error('Usuario no encontrado');

                const usuario = await res.json();

                // Actualizamos el mensaje de bienvenida
                if (welcomeMsg) {
                    welcomeMsg.textContent = `Bienvenido, ${usuario.nombre} ${usuario.apellido}`;
                }
            } catch (error) {
                console.error('Error al cargar perfil:', error);
                if (welcomeMsg) { welcomeMsg.textContent = 'Bienvenido'; }
            }
        } else {
            // Si no hay usuario en localStorage, mostramos un mensaje genérico
            if (welcomeMsg) { welcomeMsg.textContent = 'Bienvenido'; }
            console.error('No se encontró información del usuario en localStorage.');
        }
    }

    // --- CARGAR LOS FILTROS DESPLEGABLES ---
    async function cargarFiltros() {
        try {
            const [cursosRes, materiasRes] = await Promise.all([
                fetch(`${API_URL}/cursos`),
                fetch(`${API_URL}/materias`)
            ]);

            if (!cursosRes.ok || !materiasRes.ok) {
                throw new Error('No se pudieron cargar los filtros.');
            }

            const cursos = await cursosRes.json();
            const materias = await materiasRes.json();

            cursoSelect.innerHTML = '<option value="">Seleccione un curso</option>';
            cursos.forEach(curso => {
                const option = document.createElement('option');
                option.value = curso.ID;
                option.textContent = curso.nombre_curso;
                cursoSelect.appendChild(option);
            });

            materiaSelect.innerHTML = '<option value="">Seleccione una materia</option>';
            materias.forEach(materia => {
                const option = document.createElement('option');
                option.value = materia.ID;
                option.textContent = materia.nombre;
                materiaSelect.appendChild(option);
            });
        } catch (error) {
            console.error('Error al cargar filtros:', error);
            cursoSelect.innerHTML = '<option value="">Error al cargar</option>';
            materiaSelect.innerHTML = '<option value="">Error al cargar</option>';
        }
    }

    // --- MANEJAR LA BÚSQUEDA DE ALUMNOS ---
    filterForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const idCurso = cursoSelect.value;
        const idMateria = materiaSelect.value;

        if (!idCurso || !idMateria) {
            alert('Por favor, seleccione un curso y una materia.');
            return;
        }

        try {
            const res = await fetch(`${API_URL}/notas/curso/${idCurso}/materia/${idMateria}`);
            const alumnosConNotas = await res.json();

            gradesTbody.innerHTML = '';

            if (alumnosConNotas.length === 0) {
                gradesTbody.innerHTML = '<tr><td colspan="8">No se encontraron alumnos para este curso.</td></tr>';
                return;
            }

            alumnosConNotas.forEach(alumno => {
                const tr = document.createElement('tr');
                tr.dataset.dni = alumno.DNI;
                tr.innerHTML = `
                    <td>${alumno.apellido}, ${alumno.nombre}</td>
                    <td><input type="text" name="1c_informe1" value="${alumno.c1_informe1 || ''}" placeholder="-"></td>
                    <td><input type="text" name="1c_informe2" value="${alumno.c1_informe2 || ''}" placeholder="-"></td>
                    <td><input type="text" name="1c_nota_cuat" value="${alumno.c1_nota_cuat || ''}" placeholder="-" readonly></td>
                    <td><input type="text" name="2c_informe1" value="${alumno.c2_informe1 || ''}" placeholder="-"></td>
                    <td><input type="text" name="2c_informe2" value="${alumno.c2_informe2 || ''}" placeholder="-"></td>
                    <td><input type="text" name="2c_nota_cuat" value="${alumno.c2_nota_cuat || ''}" placeholder="-" readonly></td>
                    <td><input type="text" name="final_anual" value="${alumno.nota_final_anual || ''}" placeholder="-" readonly></td>
                `;
                gradesTbody.appendChild(tr);
            });
        } catch (error) {
            console.error('Error al buscar alumnos:', error);
            gradesTbody.innerHTML = '<tr><td colspan="8">Error al cargar los datos.</td></tr>';
        }
    });

    // --- MANEJAR EL GUARDADO DE CAMBIOS ---
    gradesForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const idMateria = materiaSelect.value;
        if (!idMateria) {
            alert('Debe seleccionar una materia para guardar las notas.');
            return;
        }

        const notasParaGuardar = [];
        const filas = gradesTbody.querySelectorAll('tr');

        filas.forEach(fila => {
            const dni = fila.dataset.dni;
            if (!dni) return;

            const inputs = fila.querySelectorAll('input');
            inputs.forEach(input => {
                if (input.value !== '' && !input.readOnly) {
                    notasParaGuardar.push({
                        DNI_alumno: dni,
                        periodo: input.name,
                        nota_numerica: input.value
                    });
                }
            });
        });

        if (notasParaGuardar.length === 0) {
            alert('No hay cambios para guardar.');
            return;
        }

        try {
            const res = await fetch(`${API_URL}/notas`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id_materia: idMateria,
                    id_personal_carga: 4, // SIMULACIÓN
                    notas: notasParaGuardar
                })
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.message);

            alert('¡Notas guardadas exitosamente!');
        } catch (error) {
            console.error('Error al guardar notas:', error);
            alert('Hubo un error al guardar los cambios.');
        }
    });

    // --- INICIALIZACIÓN ---
    cargarPerfilUsuario();
    cargarFiltros();
});