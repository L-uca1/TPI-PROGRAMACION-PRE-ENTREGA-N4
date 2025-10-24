
document.addEventListener('DOMContentLoaded', () => {
    const registerForm = document.getElementById('register-form'); 

    registerForm.addEventListener('submit', async (evento) => {
        evento.preventDefault(); // Evitamos que la página se recargue

        const nombre = document.getElementById('nombre').value;
        const apellido = document.getElementById('apellido').value;
        const dni = document.getElementById('dni').value;
        const email = document.getElementById('email').value;
        const nombre_usuario = document.getElementById('username').value;
        const contraseña = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirm-password').value;

        // Validación simple de contraseñas
        if (contraseña !== confirmPassword) {
            alert('Las contraseñas no coinciden.');
            return;
        }

        // Creamos el objeto para enviar al backend
        const userData = {
            nombre_usuario,
            contraseña,
            email,
            nombre,
            apellido,
            dni
        };

        try {
            const respuesta = await fetch('http://localhost:5000/api/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(userData)
            });

            const data = await respuesta.json();

            if (!respuesta.ok) {
                // Si el servidor devuelve un error (ej: 409 usuario duplicado), lo mostramos
                throw new Error(data.message || 'Error en el registro.');
            }

            // Si todo fue bien
            alert(data.message); // "Usuario registrado exitosamente..."
            window.location.href = 'login.html'; // Redirigimos al usuario a la página de login

        } catch (error) {
            console.error('Error en el registro:', error);
            alert(error.message);
        }
    });
});