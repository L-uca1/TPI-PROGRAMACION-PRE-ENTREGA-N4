
document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("login-form");

    loginForm.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        const nombre_usuario = document.getElementById("username").value;
        const contraseña = document.getElementById("password").value;

        const credenciales = {
            nombre_usuario,
            contraseña,
        };

        try {
            const respuesta = await fetch("http://localhost:5000/api/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(credenciales),
            });

            const data = await respuesta.json();

            if (!respuesta.ok) {
                throw new Error(data.message || "Error en el inicio de sesión.");
            }

            // --- GUARDAMOS EL USUARIO EN localStorage ---
            localStorage.setItem("usuarioLogueado", JSON.stringify(data.usuario));

            // --- Lógica de Redirección por Rol ---
            const rol = data.usuario.rol;
            switch (rol) {
                case "admin":
                    window.location.href = "vista_admin.html";
                    break;
                case "dpto_alumnado":
                    window.location.href = "docente_vista.html";
                    break;
                case "estudiante":
                    window.location.href = "vista_alumnos.html";
                    break;
                default:
                    // Si el rol no es reconocido, lo enviamos a una página de error o al login.
                    alert("Rol de usuario no reconocido.");
                    window.location.href = "login.html";
                    break;
            }
        } catch (error) {
            console.error("Error en el inicio de sesión:", error);
            alert(error.message); // Mostramos el mensaje de error del backend (ej: "Credenciales inválidas")
        }
    });
});
