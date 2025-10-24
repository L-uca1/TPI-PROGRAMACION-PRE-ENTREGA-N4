document.addEventListener("DOMContentLoaded", () => {
    const API_URL = "http://localhost:5000/api";

    // --- REFERENCIAS A LOS ELEMENTOS DEL DOM ---
    const welcomeMsg = document.getElementById("welcome-message");
    const usersTableBody = document.getElementById("users-table-body");
    const modal = document.getElementById('edit-user-modal');
    const closeModalButton = modal.querySelector('.modal-close');
    const editUserForm = document.getElementById('edit-user-form');
    const addNewUserBtn = document.getElementById('btn-add-new');


    let currentEditingUserId = null;

    // --- CARGAR DATOS DEL USUARIO LOGUEADO ---
    function cargarPerfilUsuario() {
        const usuarioLogueado = JSON.parse(localStorage.getItem("usuarioLogueado"));
        if (usuarioLogueado && usuarioLogueado.nombre_completo) {
            welcomeMsg.textContent = `Bienvenido, ${usuarioLogueado.nombre_completo}`;
        }
    }

    // --- CARGAR Y RENDERIZAR LA LISTA DE USUARIOS ---
    async function cargarUsuarios() {
        try {
            const res = await fetch(`${API_URL}/users`);
            if (!res.ok) throw new Error("No se pudo cargar la lista de usuarios.");
            const usuarios = await res.json();

            usersTableBody.innerHTML = "";

            usuarios.forEach((usuario) => {
                const tr = document.createElement("tr");
                let statusPill = "";
                if (usuario.estado === "aprobado") {
                    statusPill = `<span class="status-pill status-approved">Aprobado</span>`;
                } else if (usuario.estado === "pendiente") {
                    statusPill = `<span class="status-pill status-pending">Pendiente</span>`;
                } else {
                    statusPill = `<span class="status-pill status-bloqueado">Bloqueado</span>`;
                }

                let actionButton = "";
                const isAdmin = usuario.rol === "admin";
                if (usuario.estado === "pendiente") {
                    actionButton = `<button class="btn-action btn-approve" data-id="${usuario.ID}">Revisar</button>`;
                } else {
                    actionButton = `<button class="btn-action btn-edit" data-id="${usuario.ID}" ${isAdmin ? "disabled" : ""}>Editar</button>`;
                }

                tr.innerHTML = `
                    <td>${usuario.nombre_usuario}</td>
                    <td>${usuario.apellido}, ${usuario.nombre}</td>
                    <td>${usuario.email}</td>
                    <td>${usuario.rol}</td>
                    <td>${statusPill}</td>
                    <td class="actions">${actionButton}</td>
                `;
                usersTableBody.appendChild(tr);
            });
        } catch (error) {
            console.error("Error al cargar usuarios:", error);
            usersTableBody.innerHTML = '<tr><td colspan="6">Error al cargar los datos. Verifique la consola.</td></tr>';
        }
    }

    // --- MANEJAR CLICS EN LA TABLA (ABRIR Y RELLENAR MODAL) ---
    usersTableBody.addEventListener('click', async (evento) => {
        const target = evento.target;

        if (target.classList.contains('btn-edit') || target.classList.contains('btn-approve')) {
            const id = target.dataset.id;
            currentEditingUserId = id;

            try {
                const [userRes, cursosRes] = await Promise.all([
                    fetch(`${API_URL}/users/${id}`),
                    fetch(`${API_URL}/cursos`)
                ]);

                if (!userRes.ok || !cursosRes.ok) throw new Error('No se pudo obtener la información.');

                const usuario = await userRes.json();
                const cursos = await cursosRes.json();

                // Rellenar campos básicos 
                document.getElementById('edit-username').value = usuario.nombre_usuario;
                document.getElementById('edit-dni').value = usuario.DNI || 'N/A';
                document.getElementById('edit-nombre').value = usuario.nombre;
                document.getElementById('edit-apellido').value = usuario.apellido;
                document.getElementById('edit-email').value = usuario.email;

                // Rellenar select de Rol 
                const rolSelect = document.getElementById('edit-rol');
                rolSelect.innerHTML = '';
                const rolesPermitidos = ['estudiante', 'dpto_alumnado', 'admin'];
                rolesPermitidos.forEach(rol => {
                    const option = document.createElement('option');
                    option.value = rol;
                    option.textContent = rol.charAt(0).toUpperCase() + rol.slice(1).replace('_', ' ');
                    rolSelect.appendChild(option);
                });
                rolSelect.value = usuario.rol;

                // Rellenar y mostrar select de Curso 
                const cursoGroup = document.getElementById('curso-group');
                if (usuario.rol === 'estudiante') {
                    const cursoSelect = document.getElementById('edit-curso');
                    cursoSelect.innerHTML = '<option value="">Sin Asignar</option>';
                    cursos.forEach(curso => {
                        const option = document.createElement('option');
                        option.value = curso.ID;
                        option.textContent = curso.nombre_curso;
                        cursoSelect.appendChild(option);
                    });
                    cursoSelect.value = usuario.id_curso || '';
                    cursoGroup.style.display = 'block';
                } else {
                    cursoGroup.style.display = 'none';
                }

                const approveBtnModal = document.getElementById('btn-approve-modal');
                const blockBtnModal = document.getElementById('btn-block-modal');

                if (usuario.estado === 'aprobado') {
                    approveBtnModal.style.display = 'none';      // Ocultamos "Aprobar"
                    blockBtnModal.style.display = 'inline-block'; // Mostramos "Bloquear"
                } else { // Si es 'pendiente' o 'bloqueado'
                    approveBtnModal.style.display = 'inline-block'; // Mostramos "Aprobar"
                    blockBtnModal.style.display = 'none';       // Ocultamos "Bloquear"
                }

                document.querySelector('.modal-content h3').textContent = 'Editar Usuario';
                document.getElementById('edit-username').readOnly = true;
                document.getElementById('edit-dni').readOnly = true;
                document.querySelector('.modal-status-actions').style.display = 'grid'; // O 'flex', dependiendo de tu CSS
                document.getElementById('btn-delete-modal').style.display = 'block';
                editUserForm.querySelector('button[type="submit"]').textContent = 'Guardar Cambios';

                // Mostrar el modal
                modal.classList.add('show');

            } catch (error) {
                console.error("Error al abrir o rellenar el modal:", error);
                alert('Error al cargar los datos del usuario.');
            }
        }
    });

    // --- MANEJAR CLIC EN "AÑADIR NUEVO USUARIO" ---
    addNewUserBtn.addEventListener('click', async () => {
        currentEditingUserId = null;
        editUserForm.reset();

        document.querySelector('.modal-content h3').textContent = 'Crear Nuevo Usuario';
        document.getElementById('edit-username').readOnly = false;
        document.getElementById('edit-dni').readOnly = false;

        document.querySelector('.modal-status-actions').style.display = 'none';
        document.getElementById('btn-delete-modal').style.display = 'none';

        editUserForm.querySelector('button[type="submit"]').textContent = 'Crear Usuario';

        try {
            const cursosRes = await fetch(`${API_URL}/cursos`);
            if (!cursosRes.ok) throw new Error('No se pudieron cargar los cursos.');
            const cursos = await cursosRes.json();
            const roles = ['estudiante', 'dpto_alumnado', 'admin'];

            const rolSelect = document.getElementById('edit-rol');
            rolSelect.innerHTML = '<option value="">Seleccione un Rol</option>';
            roles.forEach(rol => {
                const option = document.createElement('option');
                option.value = rol;
                option.textContent = rol.charAt(0).toUpperCase() + rol.slice(1).replace('_', ' ');
                rolSelect.appendChild(option);
            });

            const cursoSelect = document.getElementById('edit-curso');
            cursoSelect.innerHTML = '<option value="">Seleccione un Curso</option>';
            cursos.forEach(curso => {
                const option = document.createElement('option');
                option.value = curso.ID;
                option.textContent = curso.nombre_curso;
                cursoSelect.appendChild(option);
            });

            const cursoGroup = document.getElementById('curso-group');
            cursoGroup.style.display = 'none';
            rolSelect.onchange = () => {
                cursoGroup.style.display = (rolSelect.value === 'estudiante') ? 'block' : 'none';
            };

        } catch (error) { console.error("Error preparando el modal de creación:", error); }

        modal.classList.add('show');
    });

    // --- MANEJAR CIERRE DEL MODAL ---
    closeModalButton.addEventListener('click', () => {
        modal.classList.remove('show');
    });

    modal.addEventListener('click', (evento) => {
        if (evento.target === modal) {
            modal.classList.remove('show');
        }
    });

    // --- MANEJAR ENVÍO DEL FORMULARIO DEL MODAL (GUARDAR CAMBIOS) ---
editUserForm.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    // --- LÓGICA DE ACTUALIZACIÓN (MODO EDICIÓN) ---
    if (currentEditingUserId) {
        const datosActualizados = {
            nombre: document.getElementById('edit-nombre').value,
            apellido: document.getElementById('edit-apellido').value,
            email: document.getElementById('edit-email').value,
            rol: document.getElementById('edit-rol').value,
            id_curso: document.getElementById('edit-curso').value || null,
            nombre_usuario: document.getElementById('edit-username').value
        };
        try {
            const res = await fetch(`${API_URL}/users/${currentEditingUserId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datosActualizados)
            });
            if (!res.ok) { const errorData = await res.json(); throw new Error(errorData.message || 'No se pudieron guardar los cambios.'); }
            alert('¡Usuario actualizado exitosamente!');
        } catch (error) {
            console.error('Error al guardar cambios:', error);
            alert(error.message);
            return;
        }
    } 
    // --- LÓGICA DE CREACIÓN (MODO AÑADIR NUEVO) ---
    else {
        const datosNuevoUsuario = {
            nombre: document.getElementById('edit-nombre').value,
            apellido: document.getElementById('edit-apellido').value,
            email: document.getElementById('edit-email').value,
            rol: document.getElementById('edit-rol').value,
            dni: document.getElementById('edit-dni').value,
            nombre_usuario: document.getElementById('edit-username').value,
            contraseña: prompt('Por favor, introduce una contraseña temporal para el nuevo usuario:')
        };

        if (!datosNuevoUsuario.contraseña) {
            return alert('La contraseña es obligatoria para crear un usuario.');
        }
        if (datosNuevoUsuario.rol === 'estudiante') {
            datosNuevoUsuario.id_curso = document.getElementById('edit-curso').value || null;
        }

        try {
            const res = await fetch(`${API_URL}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datosNuevoUsuario)
            });
            if (!res.ok) { const errorData = await res.json(); throw new Error(errorData.message || 'No se pudo crear el usuario.'); }
            alert('¡Usuario creado exitosamente! Su estado es "pendiente".');
        } catch (error) {
            console.error('Error al crear usuario:', error);
            alert(error.message);
            return;
        }
    }

    // Acciones comunes si todo fue bien
    modal.classList.remove('show');
    cargarUsuarios();
});
    // 1. Botón APROBAR
    const approveBtn = document.getElementById('btn-approve-modal');
    approveBtn.addEventListener('click', async () => {
        if (!currentEditingUserId) return;

        if (confirm(`¿Estás seguro de que quieres APROBAR al usuario #${currentEditingUserId}?`)) {
            try {
                const res = await fetch(`${API_URL}/users/${currentEditingUserId}/estado`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nuevoEstado: 'aprobado' })
                });

                if (!res.ok) throw new Error('Falló la aprobación del usuario.');

                alert('Usuario aprobado exitosamente.');
                modal.classList.remove('show');
                cargarUsuarios(); // Recargamos la tabla para ver el cambio de estado

            } catch (error) {
                alert('Error al aprobar el usuario.');
                console.error(error);
            }
        }
    });

    // 2. Botón BLOQUEAR
    const blockBtn = document.getElementById('btn-block-modal');
    blockBtn.addEventListener('click', async () => {
        if (!currentEditingUserId) return;
        if (confirm(`¿Estás seguro de que quieres BLOQUEAR al usuario #${currentEditingUserId}?`)) {
            try {
                const res = await fetch(`${API_URL}/users/${currentEditingUserId}/estado`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nuevoEstado: 'bloqueado' })
                });
                if (!res.ok) throw new Error('Falló el bloqueo del usuario.');
                alert('Usuario bloqueado exitosamente.');
                modal.classList.remove('show');
                cargarUsuarios();
            } catch (error) {
                alert('Error al bloquear el usuario.');
                console.error(error);
            }
        }
    });

    // 3. Botón ELIMINAR
    const deleteBtn = document.getElementById('btn-delete-modal');
    deleteBtn.addEventListener('click', async () => {
        if (!currentEditingUserId) return;
        if (confirm(`¡ACCIÓN IRREVERSIBLE! ¿Estás seguro de que quieres ELIMINAR PERMANENTEMENTE al usuario #${currentEditingUserId}?`)) {
            try {
                const res = await fetch(`${API_URL}/users/${currentEditingUserId}`, { method: 'DELETE' });
                if (!res.ok) throw new Error('Falló la eliminación del usuario.');
                alert('Usuario eliminado exitosamente.');
                modal.classList.remove('show');
                cargarUsuarios();
            } catch (error) {
                alert('Error al eliminar el usuario.');
                console.error(error);
            }
        }
    });

    // --- MANEJAR LA BÚSQUEDA DE USUARIOS POR DNI ---
    const searchForm = document.getElementById('search-form');
    searchForm.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        const searchInput = document.getElementById('search-input');
        const dni = searchInput.value.trim();

        // Si el campo de búsqueda está vacío, recargamos la lista completa de usuarios
        if (!dni) {
            cargarUsuarios();
            return;
        }

        try {
            const res = await fetch(`${API_URL}/users/search/dni/${dni}`);
            if (!res.ok) {
                // Si el backend devuelve un error (ej. 404)
                usersTableBody.innerHTML = `<tr><td colspan="6">No se encontró ningún usuario con el DNI proporcionado.</td></tr>`;
                return;
            }

            const usuarios = await res.json();

            usersTableBody.innerHTML = ""; // Limpiamos la tabla

            if (usuarios.length === 0) {
                usersTableBody.innerHTML = `<tr><td colspan="6">No se encontró ningún usuario con ese DNI.</td></tr>`;
                return;
            }

            // Dibujamos las filas con el resultado (probablemente solo una)
            // Este código es una copia del que está en cargarUsuarios()
            usuarios.forEach((usuario) => {
                const tr = document.createElement("tr");
                let statusPill = "";
                if (usuario.estado === "aprobado") {
                    statusPill = `<span class="status-pill status-approved">Aprobado</span>`;
                } else if (usuario.estado === "pendiente") {
                    statusPill = `<span class="status-pill status-pending">Pendiente</span>`;
                } else {
                    statusPill = `<span class="status-pill status-bloqueado">Bloqueado</span>`;
                }

                let actionButton = "";
                const isAdmin = usuario.rol === "admin";
                if (usuario.estado === "pendiente") {
                    actionButton = `<button class="btn-action btn-approve" data-id="${usuario.ID}">Revisar</button>`;
                } else {
                    actionButton = `<button class="btn-action btn-edit" data-id="${usuario.ID}" ${isAdmin ? "disabled" : ""}>Editar</button>`;
                }

                tr.innerHTML = `
                <td>${usuario.nombre_usuario}</td>
                <td>${usuario.apellido}, ${usuario.nombre}</td>
                <td>${usuario.email}</td>
                <td>${usuario.rol}</td>
                <td>${statusPill}</td>
                <td class="actions">${actionButton}</td>
            `;
                usersTableBody.appendChild(tr);
            });

        } catch (error) {
            console.error('Error en la búsqueda:', error);
            usersTableBody.innerHTML = `<tr><td colspan="6">Ocurrió un error al realizar la búsqueda.</td></tr>`;
        }
    });

    // --- INICIALIZACIÓN ---
    cargarPerfilUsuario();
    cargarUsuarios();
});