document.addEventListener('DOMContentLoaded', async () => {
    const usuarioLogueado = JSON.parse(localStorage.getItem('usuarioLogueado'));

    if (!usuarioLogueado || !usuarioLogueado.dni) {
        document.body.innerHTML = "<h1>Acceso denegado. Por favor, inicie sesión.</h1>";
        return;
    }

    const dniAlumno = usuarioLogueado.dni;
    const API_URL = 'http://localhost:5000/api';

    // Referencias a los elementos del DOM que vamos a actualizar
    const welcomeMsg = document.getElementById('user-welcome');
    const studentName = document.getElementById('student-name');
    const studentCourse = document.getElementById('student-course');
    const tablaNotasBody = document.getElementById('tabla-notas');

    async function cargarDatosAlumno() {
        try {
            // Hacemos la única llamada al backend
            const respuesta = await fetch(`http://localhost:5000/api/alumnos/${dniAlumno}/notas`);
            if (!respuesta.ok) {
                throw new Error('No se pudieron cargar los datos del alumno.');
            }
            const data = await respuesta.json(); // { perfil: {...}, notas: [...] }

            // --- 1. Actualizar el Perfil ---
            const perfil = data.perfil;
            if (welcomeMsg) welcomeMsg.textContent = `Bienvenido, ${perfil.nombre} ${perfil.apellido}`; // Verificación de existencia
            if (studentName) studentName.textContent = `${perfil.apellido}, ${perfil.nombre}`;
            if (studentCourse) studentCourse.textContent = perfil.nombre_curso;


            // --- 2. Actualizar la Tabla de Notas ---
            const notas = data.notas;
            const notasAgrupadas = agruparNotasPorMateria(notas);
            renderizarTabla(notasAgrupadas);

        } catch (error) {
            console.error('Error:', error);
            tablaNotasBody.innerHTML = `<tr><td colspan="8">Error al cargar las calificaciones.</td></tr>`;
        }
    }

    function agruparNotasPorMateria(notas) {
        const materias = {};
        notas.forEach(nota => {
            if (!materias[nota.materia_nombre]) {
                materias[nota.materia_nombre] = {};
            }
            materias[nota.materia_nombre][nota.periodo] = nota.nota_numerica;
        });
        return materias;
    }

    function renderizarTabla(notasAgrupadas) {
        tablaNotasBody.innerHTML = '';
        // Obtenemos una lista de todas las materias del alumno
        const todasLasMaterias = ['Matemática', 'Inglés Técnico', 'Marco Jurídico', 'Asistencia II', 'Hardware IV', 'Prácticas Profesionalizantes II', 'Programación IV', 'Redes III'];

        todasLasMaterias.forEach(materia => {
            const notasMateria = notasAgrupadas[materia] || {}; // Usamos un objeto vacío si no hay notas para esa materia
            const tr = document.createElement('tr');

            tr.innerHTML = `
                <td>${materia}</td>
                <td>${notasMateria['1c_informe1'] || '-'}</td>
                <td>${notasMateria['1c_informe2'] || '-'}</td>
                <td>${notasMateria['1c_nota_cuat'] || '-'}</td>
                <td>${notasMateria['2c_informe1'] || '-'}</td>
                <td>${notasMateria['2c_informe2'] || '-'}</td>
                <td>${notasMateria['2c_nota_cuat'] || '-'}</td>
                <td>${notasMateria['final_anual'] || '-'}</td>
            `;
            tablaNotasBody.appendChild(tr);
        });
    }

    // --- INICIAMOS LA CARGA DE DATOS ---
    cargarDatosAlumno();
});