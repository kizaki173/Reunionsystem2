const ApiClient = (() => {
    const baseUrl = "/api";

    async function request(endpoint, options = {}) {
        const response = await fetch(`${baseUrl}${endpoint}`, {
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
                ...(options.headers || {}),
            },
            ...options,
        });

        if (response.status === 204) {
            return null;
        }

        const contentType = response.headers.get("content-type") || "";
        const isJson = contentType.includes("application/json");
        const rawText = await response.text();
        const payload = isJson && rawText ? JSON.parse(rawText) : rawText;

        if (!response.ok) {
            let message = `Error HTTP ${response.status}`;
            if (typeof payload === "string" && payload.trim()) {
                message = payload;
            } else if (payload && typeof payload === "object") {
                if (payload.title || payload.detail) {
                    message = [payload.title, payload.detail].filter(Boolean).join(" - ");
                } else if (payload.errors) {
                    const firstError = Object.values(payload.errors).flat()[0];
                    if (firstError) message = firstError;
                } else if (payload.message) {
                    message = payload.message;
                }
            }
            throw new Error(message);
        }

        return payload;
    }

    return {
        // Salas
        getSalas: () => request("/Salas"),
        createSala: (salaCreateDto) =>
            request("/Salas", {
                method: "POST",
                body: JSON.stringify(salaCreateDto),
            }),
        updateSala: (id, salaUpdateDto) =>
            request(`/Salas/${id}`, {
                method: "PUT",
                body: JSON.stringify(salaUpdateDto),
            }),
        deleteSala: (id) =>
            request(`/Salas/${id}`, {
                method: "DELETE",
            }),

        // Reservas
        getReservas: () => request("/Reservas"),
        createReserva: (reservaCreateDto) =>
            request("/Reservas", {
                method: "POST",
                body: JSON.stringify(reservaCreateDto),
            }),
        deleteReserva: (id) =>
            request(`/Reservas/${id}`, {
                method: "DELETE",
            }),

        // Empleados
        getEmpleados: () => request("/Empleados"),
        createEmpleado: (empleadoCreateDto) =>
            request("/Empleados", {
                method: "POST",
                body: JSON.stringify(empleadoCreateDto),
            }),
        deleteEmpleado: (id) =>
            request(`/Empleados/${id}`, {
                method: "DELETE",
            }),

        // Horarios
        getHorarios: () => request("/Horarios"),
        createHorario: (horarioCreateDto) =>
            request("/Horarios", {
                method: "POST",
                body: JSON.stringify(horarioCreateDto),
            }),
    };
})();