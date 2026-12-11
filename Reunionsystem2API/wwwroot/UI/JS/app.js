document.addEventListener("DOMContentLoaded", () => {
    const feedbackBanner = document.getElementById("feedback-banner");
    const navButtons = document.querySelectorAll(".nav__btn[data-section]");
    const sections = document.querySelectorAll(".view-section");

    const statSalasCount = document.getElementById("stat-salas-count");
    const statReservasCount = document.getElementById("stat-reservas-count");
    const statEmpleadosCount = document.getElementById("stat-empleados-count");

    // Modal de reservas por sala
    const salaModal = document.getElementById("sala-reservas-modal");
    const modalSalaTitle = document.getElementById("modal-sala-title");
    const modalSalaSubtitle = document.getElementById("modal-sala-subtitle");
    const tbodyModalReservas = document.getElementById("tbody-modal-reservas");
    const btnCloseModal = document.getElementById("btn-close-modal");

    // Modal de editar sala
    const editarSalaModal = document.getElementById("sala-editar-modal");
    const formEditarSala = document.getElementById("form-editar-sala");
    const inputEditarSalaId = document.getElementById("editar-sala-id");
    const inputEditarSalaNombre = document.getElementById("editar-sala-nombre");
    const inputEditarSalaCapacidad = document.getElementById("editar-sala-capacidad");
    const inputEditarSalaUbicacion = document.getElementById("editar-sala-ubicacion");
    const btnCloseEditModal = document.getElementById("btn-close-edit-modal");
    const btnCancelEditSala = document.getElementById("btn-cancel-edit-sala");

    // Selectores en Nueva Reserva
    const selectReservaHorario = document.getElementById("reserva-horario-id");

    const salaPicker = {
        container: document.getElementById("reserva-sala-picker"),
        hiddenInput: document.getElementById("reserva-sala-id"),
        trigger: document.getElementById("reserva-sala-trigger"),
        label: document.getElementById("reserva-sala-label"),
        dropdown: document.getElementById("reserva-sala-dropdown"),
        searchInput: document.getElementById("reserva-sala-search"),
        optionsList: document.getElementById("reserva-sala-options"),
        placeholder: "Selecciona o busca una sala...",
    };

    const empleadoPicker = {
        container: document.getElementById("reserva-empleado-picker"),
        hiddenInput: document.getElementById("reserva-empleado-id"),
        trigger: document.getElementById("reserva-empleado-trigger"),
        label: document.getElementById("reserva-empleado-label"),
        dropdown: document.getElementById("reserva-empleado-dropdown"),
        searchInput: document.getElementById("reserva-empleado-search"),
        optionsList: document.getElementById("reserva-empleado-options"),
        placeholder: "Selecciona o busca un empleado...",
    };

    let salasCache = [];
    let reservasCache = [];
    let empleadosCache = [];
    let horariosCache = [];
    let editingSalaId = null;

    function showFeedback(message, type = "success") {
        feedbackBanner.textContent = message;
        feedbackBanner.className = `feedback feedback--${type}`;
    }

    function hideFeedback() {
        feedbackBanner.textContent = "";
        feedbackBanner.className = "feedback is-hidden";
    }

    function escapeHtml(value) {
        return String(value ?? "")
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#39;");
    }

    function formatDate(dateValue) {
        if (!dateValue) return "";
        return String(dateValue).split("T")[0];
    }

    function formatTimeShort(timeValue) {
        if (!timeValue) return "";
        const str = String(timeValue);
        return str.length >= 5 ? str.slice(0, 5) : str;
    }

    function normalizeTimeSpan(timeInputValue) {
        if (!timeInputValue) return "";
        return timeInputValue.length === 5 ? `${timeInputValue}:00` : timeInputValue;
    }

    function formatHorarioLabel(horarioId) {
        const idNum = Number(horarioId);
        const horario = horariosCache.find((h) => Number(h.id ?? h.Id) === idNum);
        if (!horario) {
            return `Horario #${horarioId}`;
        }
        const inicio = formatTimeShort(horario.horaInicio ?? horario.HoraInicio);
        const fin = formatTimeShort(horario.horaFin ?? horario.HoraFin);
        return inicio && fin ? `${inicio} - ${fin}` : `Horario #${idNum}`;
    }

    function populateHorariosSelect(horarios) {
        if (!selectReservaHorario) return;

        horariosCache = Array.isArray(horarios) ? horarios : [];

        if (horariosCache.length === 0) {
            selectReservaHorario.innerHTML = `<option value="">Sin horarios disponibles</option>`;
            return;
        }

        selectReservaHorario.innerHTML = [
            `<option value="">Selecciona un horario...</option>`,
            ...horariosCache.map((h) => {
                const id = h.id ?? h.Id;
                const inicio = formatTimeShort(h.horaInicio ?? h.HoraInicio);
                const fin = formatTimeShort(h.horaFin ?? h.HoraFin);
                const label = inicio && fin ? `${inicio} - ${fin} (#${id})` : `Horario #${id}`;
                return `<option value="${escapeHtml(id)}">${escapeHtml(label)}</option>`;
            }),
        ].join("");
    }

    // --- SELECTORES BUSCABLES (SALA Y EMPLEADO) ---
    function closeAllPickers(exceptPicker = null) {
        [salaPicker, empleadoPicker].forEach((picker) => {
            if (!picker || !picker.dropdown || !picker.trigger) return;
            if (picker === exceptPicker) return;
            picker.dropdown.classList.add("is-hidden");
            picker.trigger.setAttribute("aria-expanded", "false");
        });
    }

    function setPickerSelection(picker, item) {
        if (!picker || !picker.hiddenInput || !picker.label) return;

        if (!item) {
            picker.hiddenInput.value = "";
            picker.label.textContent = picker.placeholder;
            picker.label.classList.add("is-placeholder");
            return;
        }

        picker.hiddenInput.value = String(item.id);
        picker.label.textContent = item.selectedText;
        picker.label.classList.remove("is-placeholder");
    }

    function renderPickerOptions(picker, items, filterText = "") {
        if (!picker || !picker.optionsList) return;

        const query = filterText.trim().toLowerCase();
        const selectedId = Number(picker.hiddenInput ? picker.hiddenInput.value : 0);

        const filtered = items.filter((item) => {
            if (!query) return true;
            return item.searchText.includes(query);
        });

        if (filtered.length === 0) {
            picker.optionsList.innerHTML = `<li class="searchable-select__empty">No se encontraron coincidencias.</li>`;
            return;
        }

        picker.optionsList.innerHTML = filtered
            .map((item) => {
                const isSelected = selectedId > 0 && Number(item.id) === selectedId;
                return `
                  <li
                    class="searchable-select__option ${isSelected ? "is-selected" : ""}"
                    data-option-id="${escapeHtml(item.id)}"
                    role="option"
                    aria-selected="${isSelected ? "true" : "false"}"
                  >
                    <span class="searchable-select__option-main">${escapeHtml(item.mainText)}</span>
                    ${item.subText ? `<span class="searchable-select__option-sub">${escapeHtml(item.subText)}</span>` : ""}
                  </li>`;
            })
            .join("");
    }

    function getSalaPickerItems() {
        return salasCache.map((sala) => {
            const id = sala.id ?? sala.Id;
            const nombre = sala.nombre ?? sala.Nombre ?? "";
            const ubicacion = sala.ubicacion ?? sala.Ubicacion ?? "";
            const capacidad = sala.capacidad ?? sala.Capacidad ?? "";
            return {
                id,
                mainText: `#${id} · ${nombre}`,
                subText: [ubicacion, capacidad ? `Cap. ${capacidad}` : ""].filter(Boolean).join(" · "),
                selectedText: `#${id} — ${nombre}`,
                searchText: `${id} #${id} ${nombre} ${ubicacion} ${capacidad}`.toLowerCase(),
            };
        });
    }

    function getEmpleadoPickerItems() {
        return empleadosCache.map((emp) => {
            const id = emp.id ?? emp.Id;
            const nombre = emp.nombre ?? emp.Nombre ?? "";
            const departamento = emp.departamento ?? emp.Departamento ?? "";
            const correo = emp.correo ?? emp.Correo ?? "";
            return {
                id,
                mainText: `#${id} · ${nombre}`,
                subText: [departamento, correo].filter(Boolean).join(" · "),
                selectedText: `#${id} — ${nombre}`,
                searchText: `${id} #${id} ${nombre} ${departamento} ${correo}`.toLowerCase(),
            };
        });
    }

    function syncSalaPicker() {
        const items = getSalaPickerItems();
        const currentId = Number(salaPicker.hiddenInput ? salaPicker.hiddenInput.value : 0);
        const currentItem = items.find((i) => Number(i.id) === currentId) || null;
        setPickerSelection(salaPicker, currentItem);
        renderPickerOptions(salaPicker, items, salaPicker.searchInput ? salaPicker.searchInput.value : "");
    }

    function syncEmpleadoPicker() {
        const items = getEmpleadoPickerItems();
        const currentId = Number(empleadoPicker.hiddenInput ? empleadoPicker.hiddenInput.value : 0);
        const currentItem = items.find((i) => Number(i.id) === currentId) || null;
        setPickerSelection(empleadoPicker, currentItem);
        renderPickerOptions(empleadoPicker, items, empleadoPicker.searchInput ? empleadoPicker.searchInput.value : "");
    }

    function setupSearchablePicker(picker, getItemsFn) {
        if (!picker || !picker.trigger || !picker.dropdown || !picker.searchInput || !picker.optionsList) {
            return;
        }

        picker.trigger.addEventListener("click", (event) => {
            event.stopPropagation();
            const willOpen = picker.dropdown.classList.contains("is-hidden");
            closeAllPickers(willOpen ? picker : null);

            if (willOpen) {
                picker.dropdown.classList.remove("is-hidden");
                picker.trigger.setAttribute("aria-expanded", "true");
                picker.searchInput.value = "";
                renderPickerOptions(picker, getItemsFn(), "");
                picker.searchInput.focus();
            } else {
                picker.dropdown.classList.add("is-hidden");
                picker.trigger.setAttribute("aria-expanded", "false");
            }
        });

        picker.searchInput.addEventListener("input", () => {
            renderPickerOptions(picker, getItemsFn(), picker.searchInput.value);
        });

        picker.searchInput.addEventListener("click", (event) => {
            event.stopPropagation();
        });

        picker.optionsList.addEventListener("click", (event) => {
            event.stopPropagation();
            const optionEl = event.target.closest("[data-option-id]");
            if (!optionEl) return;

            const optionId = Number(optionEl.dataset.optionId);
            const selectedItem = getItemsFn().find((item) => Number(item.id) === optionId);
            if (!selectedItem) return;

            setPickerSelection(picker, selectedItem);
            picker.dropdown.classList.add("is-hidden");
            picker.trigger.setAttribute("aria-expanded", "false");
        });
    }

    setupSearchablePicker(salaPicker, getSalaPickerItems);
    setupSearchablePicker(empleadoPicker, getEmpleadoPickerItems);

    document.addEventListener("click", (event) => {
        if (!event.target.closest(".searchable-select")) {
            closeAllPickers(null);
        }
    });

    function formatDayAndDate(dateValue) {
        const cleanDate = formatDate(dateValue);
        if (!cleanDate) return "";

        const parts = cleanDate.split("-");
        if (parts.length !== 3) return cleanDate;

        const year = Number(parts[0]);
        const month = Number(parts[1]) - 1;
        const day = Number(parts[2]);
        const localDate = new Date(year, month, day);

        if (Number.isNaN(localDate.getTime())) return cleanDate;

        const weekday = localDate.toLocaleDateString("es-ES", { weekday: "long" });
        const capitalizedDay = weekday.charAt(0).toUpperCase() + weekday.slice(1);
        return `${capitalizedDay} ${day} (${cleanDate})`;
    }

    function setEmptyRow(tbody, colSpan, text) {
        tbody.innerHTML = `<tr><td colspan="${colSpan}" class="table__empty">${escapeHtml(text)}</td></tr>`;
    }

    function renderDeleteButton(entity, id, label) {
        return `
      <button
        type="button"
        class="btn-delete"
        data-delete-entity="${escapeHtml(entity)}"
        data-delete-id="${escapeHtml(id)}"
        title="Eliminar ${escapeHtml(label)}"
        aria-label="Eliminar ${escapeHtml(label)}"
      >
        <svg class="btn-delete__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 6h18" />
          <path d="M8 6V4h8v2" />
          <path d="M19 6l-1 14H6L5 6" />
          <path d="M10 11v6" />
          <path d="M14 11v6" />
        </svg>
      </button>`;
    }

    function openSalaReservasModal(salaId) {
        const sala = salasCache.find((s) => Number(s.id ?? s.Id) === Number(salaId));
        const salaNombre = sala ? (sala.nombre ?? sala.Nombre) : `Sala #${salaId}`;
        const salaUbicacion = sala ? (sala.ubicacion ?? sala.Ubicacion) : "";

        modalSalaTitle.textContent = `Reservas — ${salaNombre}`;
        modalSalaSubtitle.textContent = salaUbicacion
            ? `ID #${salaId} · ${salaUbicacion}`
            : `ID #${salaId}`;

        const reservasDeSala = reservasCache.filter(
            (r) => Number(r.salaId ?? r.SalaId) === Number(salaId)
        );

        if (reservasDeSala.length === 0) {
            setEmptyRow(tbodyModalReservas, 4, "Esta sala no tiene reservas registradas.");
        } else {
            tbodyModalReservas.innerHTML = reservasDeSala
                .map((r) => {
                    const id = r.id ?? r.Id;
                    const empleadoText =
                        r.empleadoNombre ?? r.EmpleadoNombre ?? `Empleado #${r.empleadoId ?? r.EmpleadoId}`;
                    const horarioId = r.horarioId ?? r.HorarioId;
                    const horarioText = formatHorarioLabel(horarioId);
                    const fechaTexto = formatDayAndDate(r.fecha ?? r.Fecha);

                    return `
            <tr>
              <td>${escapeHtml(id)}</td>
              <td>${escapeHtml(fechaTexto)}</td>
              <td>${escapeHtml(empleadoText)}</td>
              <td>${escapeHtml(horarioText)}</td>
            </tr>`;
                })
                .join("");
        }

        salaModal.classList.remove("is-hidden");
    }

    function closeSalaReservasModal() {
        salaModal.classList.add("is-hidden");
    }

    btnCloseModal.addEventListener("click", closeSalaReservasModal);

    salaModal.addEventListener("click", (event) => {
        if (event.target.dataset.closeModal === "true") {
            closeSalaReservasModal();
        }
    });

    function openEditarSalaModal(salaId) {
        const sala = salasCache.find((s) => Number(s.id ?? s.Id) === Number(salaId));
        if (!sala) {
            showFeedback("No se encontraron los datos de la sala seleccionada.", "error");
            return;
        }

        const id = sala.id ?? sala.Id;
        editingSalaId = Number(id);

        inputEditarSalaId.value = String(id);
        inputEditarSalaNombre.value = sala.nombre ?? sala.Nombre ?? "";
        inputEditarSalaCapacidad.value = sala.capacidad ?? sala.Capacidad ?? "";
        inputEditarSalaUbicacion.value = sala.ubicacion ?? sala.Ubicacion ?? "";

        editarSalaModal.classList.remove("is-hidden");
        inputEditarSalaNombre.focus();
    }

    function closeEditarSalaModal() {
        editingSalaId = null;
        editarSalaModal.classList.add("is-hidden");
    }

    btnCloseEditModal.addEventListener("click", closeEditarSalaModal);
    btnCancelEditSala.addEventListener("click", closeEditarSalaModal);

    editarSalaModal.addEventListener("click", (event) => {
        if (event.target.dataset.closeEditModal === "true") {
            closeEditarSalaModal();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeAllPickers(null);
            if (!editarSalaModal.classList.contains("is-hidden")) {
                closeEditarSalaModal();
            } else if (!salaModal.classList.contains("is-hidden")) {
                closeSalaReservasModal();
            }
        }
    });

    // --- SALAS ---
    const tbodySalas = document.getElementById("tbody-salas");
    const formSala = document.getElementById("form-sala");
    const btnRefreshSalas = document.getElementById("btn-refresh-salas");

    function renderSalas(salas) {
        salasCache = Array.isArray(salas) ? salas : [];
        syncSalaPicker();

        if (salasCache.length === 0) {
            if (statSalasCount) statSalasCount.textContent = "0";
            setEmptyRow(tbodySalas, 5, "No hay salas registradas.");
            return;
        }

        if (statSalasCount) statSalasCount.textContent = String(salasCache.length);

        tbodySalas.innerHTML = salasCache
            .map((sala) => {
                const id = sala.id ?? sala.Id;
                const nombre = sala.nombre ?? sala.Nombre;
                return `
          <tr data-sala-id="${escapeHtml(id)}" title="Haz clic para ver las reservas de esta sala">
            <td>${escapeHtml(id)}</td>
            <td>${escapeHtml(nombre)}</td>
            <td>${escapeHtml(sala.capacidad ?? sala.Capacidad)}</td>
            <td>${escapeHtml(sala.ubicacion ?? sala.Ubicacion)}</td>
            <td>
              <div class="row-actions">
                <button
                  type="button"
                  class="btn-view"
                  data-edit-sala-id="${escapeHtml(id)}"
                >
                  Editar
                </button>
                ${renderDeleteButton("sala", id, `sala ${nombre}`)}
              </div>
            </td>
          </tr>`;
            })
            .join("");
    }

    async function loadSalas(showSuccess = false) {
        try {
            const salas = await ApiClient.getSalas();
            renderSalas(salas);
            if (showSuccess) showFeedback("Lista de salas actualizada.", "success");
        } catch (error) {
            setEmptyRow(tbodySalas, 5, "No se pudieron cargar las salas.");
            showFeedback(`Error al cargar salas: ${error.message}`, "error");
        }
    }

    formSala.addEventListener("submit", async (event) => {
        event.preventDefault();
        hideFeedback();

        const dto = {
            Nombre: document.getElementById("sala-nombre").value.trim(),
            Capacidad: Number(document.getElementById("sala-capacidad").value),
            Ubicacion: document.getElementById("sala-ubicacion").value.trim(),
        };

        if (!dto.Nombre || dto.Capacidad <= 0 || !dto.Ubicacion) {
            showFeedback("Completa el nombre, una capacidad mayor a 0 y la ubicación.", "error");
            return;
        }

        try {
            await ApiClient.createSala(dto);
            formSala.reset();
            showFeedback("Sala registrada correctamente.", "success");
            await loadSalas(false);
        } catch (error) {
            showFeedback(`No se pudo registrar la sala: ${error.message}`, "error");
        }
    });

    formEditarSala.addEventListener("submit", async (event) => {
        event.preventDefault();
        hideFeedback();

        if (!editingSalaId) return;

        const dto = {
            Nombre: inputEditarSalaNombre.value.trim(),
            Capacidad: Number(inputEditarSalaCapacidad.value),
            Ubicacion: inputEditarSalaUbicacion.value.trim(),
        };

        if (!dto.Nombre || dto.Capacidad <= 0 || !dto.Ubicacion) {
            showFeedback("Completa el nombre, una capacidad mayor a 0 y la ubicación.", "error");
            return;
        }

        try {
            await ApiClient.updateSala(editingSalaId, dto);
            closeEditarSalaModal();
            showFeedback("Sala actualizada correctamente.", "success");
            await Promise.all([loadSalas(false), loadReservas(false)]);
        } catch (error) {
            showFeedback(`No se pudo actualizar la sala: ${error.message}`, "error");
        }
    });

    tbodySalas.addEventListener("click", async (event) => {
        const deleteBtn = event.target.closest(".btn-delete[data-delete-id]");
        if (deleteBtn) {
            event.stopPropagation();
            const id = Number(deleteBtn.dataset.deleteId);
            if (!id) return;

            if (!confirm(`¿Seguro que deseas eliminar la sala #${id}?`)) return;

            hideFeedback();
            try {
                await ApiClient.deleteSala(id);
                showFeedback("Sala eliminada correctamente.", "success");
                await loadSalas(false);
            } catch (error) {
                showFeedback(`No se pudo eliminar la sala: ${error.message}`, "error");
            }
            return;
        }

        const editBtn = event.target.closest("[data-edit-sala-id]");
        if (editBtn) {
            event.stopPropagation();
            const salaId = Number(editBtn.dataset.editSalaId);
            if (salaId) {
                openEditarSalaModal(salaId);
            }
            return;
        }

        const row = event.target.closest("tr[data-sala-id]");
        const salaId = row ? Number(row.dataset.salaId) : null;

        if (salaId) {
            await Promise.all([loadReservas(false), loadHorarios(false)]);
            openSalaReservasModal(salaId);
        }
    });

    btnRefreshSalas.addEventListener("click", () => loadSalas(true));

    // --- RESERVAS ---
    const tbodyReservas = document.getElementById("tbody-reservas");
    const formReserva = document.getElementById("form-reserva");
    const btnRefreshReservas = document.getElementById("btn-refresh-reservas");

    function renderReservas(reservas) {
        reservasCache = Array.isArray(reservas) ? reservas : [];

        if (reservasCache.length === 0) {
            if (statReservasCount) statReservasCount.textContent = "0";
            setEmptyRow(tbodyReservas, 6, "No hay reservas registradas.");
            return;
        }

        if (statReservasCount) statReservasCount.textContent = String(reservasCache.length);

        tbodyReservas.innerHTML = reservasCache
            .map((r) => {
                const id = r.id ?? r.Id;
                const salaText = r.salaNombre ?? r.SalaNombre ?? `Sala #${r.salaId ?? r.SalaId}`;
                const empleadoText =
                    r.empleadoNombre ?? r.EmpleadoNombre ?? `Empleado #${r.empleadoId ?? r.EmpleadoId}`;
                const horarioId = r.horarioId ?? r.HorarioId;
                const horarioText = formatHorarioLabel(horarioId);
                return `
          <tr>
            <td>${escapeHtml(id)}</td>
            <td>${escapeHtml(salaText)}</td>
            <td>${escapeHtml(empleadoText)}</td>
            <td>${escapeHtml(horarioText)}</td>
            <td>${escapeHtml(formatDate(r.fecha ?? r.Fecha))}</td>
            <td>${renderDeleteButton("reserva", id, `reserva #${id}`)}</td>
          </tr>`;
            })
            .join("");
    }

    async function loadReservas(showSuccess = false) {
        try {
            const reservas = await ApiClient.getReservas();
            renderReservas(reservas);
            if (showSuccess) showFeedback("Lista de reservas actualizada.", "success");
        } catch (error) {
            setEmptyRow(tbodyReservas, 6, "No se pudieron cargar las reservas.");
            showFeedback(`Error al cargar reservas: ${error.message}`, "error");
        }
    }

    formReserva.addEventListener("submit", async (event) => {
        event.preventDefault();
        hideFeedback();

        const fechaRaw = document.getElementById("reserva-fecha").value;
        const dto = {
            SalaId: Number(salaPicker.hiddenInput ? salaPicker.hiddenInput.value : 0),
            EmpleadoId: Number(empleadoPicker.hiddenInput ? empleadoPicker.hiddenInput.value : 0),
            HorarioId: Number(selectReservaHorario ? selectReservaHorario.value : 0),
            Fecha: fechaRaw ? `${fechaRaw}T00:00:00` : "",
        };

        if (dto.SalaId <= 0 || dto.EmpleadoId <= 0 || dto.HorarioId <= 0 || !fechaRaw) {
            showFeedback("Selecciona una sala, un empleado, un horario válido y la fecha.", "error");
            return;
        }

        try {
            await ApiClient.createReserva(dto);
            formReserva.reset();
            setPickerSelection(salaPicker, null);
            setPickerSelection(empleadoPicker, null);
            showFeedback("Reserva registrada correctamente.", "success");
            await loadReservas(false);
        } catch (error) {
            showFeedback(`No se pudo registrar la reserva: ${error.message}`, "error");
        }
    });

    tbodyReservas.addEventListener("click", async (event) => {
        const btn = event.target.closest(".btn-delete[data-delete-id]");
        if (!btn) return;

        const id = Number(btn.dataset.deleteId);
        if (!id) return;

        if (!confirm(`¿Seguro que deseas eliminar la reserva #${id}?`)) return;

        hideFeedback();
        try {
            await ApiClient.deleteReserva(id);
            showFeedback("Reserva eliminada correctamente.", "success");
            await loadReservas(false);
        } catch (error) {
            showFeedback(`No se pudo eliminar la reserva: ${error.message}`, "error");
        }
    });

    btnRefreshReservas.addEventListener("click", async () => {
        await Promise.all([loadReservas(true), loadSalas(false), loadEmpleados(false), loadHorarios(false)]);
    });

    // --- EMPLEADOS ---
    const tbodyEmpleados = document.getElementById("tbody-empleados");
    const formEmpleado = document.getElementById("form-empleado");
    const btnRefreshEmpleados = document.getElementById("btn-refresh-empleados");

    function renderEmpleados(empleados) {
        empleadosCache = Array.isArray(empleados) ? empleados : [];
        syncEmpleadoPicker();

        if (empleadosCache.length === 0) {
            if (statEmpleadosCount) statEmpleadosCount.textContent = "0";
            setEmptyRow(tbodyEmpleados, 5, "No hay empleados registrados.");
            return;
        }

        if (statEmpleadosCount) statEmpleadosCount.textContent = String(empleadosCache.length);

        tbodyEmpleados.innerHTML = empleadosCache
            .map((emp) => {
                const id = emp.id ?? emp.Id;
                const nombre = emp.nombre ?? emp.Nombre;
                return `
          <tr>
            <td>${escapeHtml(id)}</td>
            <td>${escapeHtml(nombre)}</td>
            <td>${escapeHtml(emp.correo ?? emp.Correo)}</td>
            <td>${escapeHtml(emp.departamento ?? emp.Departamento)}</td>
            <td>${renderDeleteButton("empleado", id, `empleado ${nombre}`)}</td>
          </tr>`;
            })
            .join("");
    }

    async function loadEmpleados(showSuccess = false) {
        try {
            const empleados = await ApiClient.getEmpleados();
            renderEmpleados(empleados);
            if (showSuccess) showFeedback("Lista de empleados actualizada.", "success");
        } catch (error) {
            setEmptyRow(tbodyEmpleados, 5, "No se pudieron cargar los empleados.");
            showFeedback(`Error al cargar empleados: ${error.message}`, "error");
        }
    }

    formEmpleado.addEventListener("submit", async (event) => {
        event.preventDefault();
        hideFeedback();

        const dto = {
            Nombre: document.getElementById("empleado-nombre").value.trim(),
            Correo: document.getElementById("empleado-correo").value.trim(),
            Departamento: document.getElementById("empleado-departamento").value.trim(),
        };

        if (!dto.Nombre || !dto.Correo || !dto.Departamento) {
            showFeedback("Completa el nombre, correo y departamento del empleado.", "error");
            return;
        }

        try {
            await ApiClient.createEmpleado(dto);
            formEmpleado.reset();
            showFeedback("Empleado registrado correctamente.", "success");
            await loadEmpleados(false);
        } catch (error) {
            showFeedback(`No se pudo registrar el empleado: ${error.message}`, "error");
        }
    });

    tbodyEmpleados.addEventListener("click", async (event) => {
        const btn = event.target.closest(".btn-delete[data-delete-id]");
        if (!btn) return;

        const id = Number(btn.dataset.deleteId);
        if (!id) return;

        if (!confirm(`¿Seguro que deseas eliminar el empleado #${id}?`)) return;

        hideFeedback();
        try {
            await ApiClient.deleteEmpleado(id);
            showFeedback("Empleado eliminado correctamente.", "success");
            await loadEmpleados(false);
        } catch (error) {
            showFeedback(`No se pudo eliminar el empleado: ${error.message}`, "error");
        }
    });

    btnRefreshEmpleados.addEventListener("click", () => loadEmpleados(true));

    // --- HORARIOS ---
    const tbodyHorarios = document.getElementById("tbody-horarios");
    const formHorario = document.getElementById("form-horario");
    const btnRefreshHorarios = document.getElementById("btn-refresh-horarios");

    function renderHorariosTable(horarios) {
        if (!tbodyHorarios) return;

        const lista = Array.isArray(horarios) ? horarios : [];
        if (lista.length === 0) {
            setEmptyRow(tbodyHorarios, 3, "No hay horarios registrados.");
            return;
        }

        tbodyHorarios.innerHTML = lista
            .map((h) => {
                const id = h.id ?? h.Id;
                const inicio = formatTimeShort(h.horaInicio ?? h.HoraInicio);
                const fin = formatTimeShort(h.horaFin ?? h.HoraFin);
                return `
          <tr>
            <td>${escapeHtml(id)}</td>
            <td>${escapeHtml(inicio)}</td>
            <td>${escapeHtml(fin)}</td>
          </tr>`;
            })
            .join("");
    }

    async function loadHorarios(showSuccess = false) {
        try {
            const horarios = await ApiClient.getHorarios();
            populateHorariosSelect(horarios);
            renderHorariosTable(horarios);
            if (showSuccess) showFeedback("Lista de horarios actualizada.", "success");
        } catch (error) {
            if (selectReservaHorario) {
                selectReservaHorario.innerHTML = `<option value="">Error al cargar horarios</option>`;
            }
            if (tbodyHorarios) {
                setEmptyRow(tbodyHorarios, 3, "No se pudieron cargar los horarios.");
            }
            showFeedback(`No se pudieron cargar los horarios: ${error.message}`, "error");
        }
    }

    if (formHorario) {
        formHorario.addEventListener("submit", async (event) => {
            event.preventDefault();
            hideFeedback();

            const inicioRaw = document.getElementById("horario-inicio").value;
            const finRaw = document.getElementById("horario-fin").value;

            if (!inicioRaw || !finRaw) {
                showFeedback("Selecciona la hora de inicio y la hora de fin.", "error");
                return;
            }

            if (finRaw <= inicioRaw) {
                showFeedback("La hora de fin debe ser posterior a la hora de inicio.", "error");
                return;
            }

            const dto = {
                HoraInicio: normalizeTimeSpan(inicioRaw),
                HoraFin: normalizeTimeSpan(finRaw),
            };

            try {
                await ApiClient.createHorario(dto);
                formHorario.reset();
                showFeedback("Horario registrado correctamente.", "success");
                await loadHorarios(false);
            } catch (error) {
                showFeedback(`No se pudo registrar el horario: ${error.message}`, "error");
            }
        });
    }

    if (btnRefreshHorarios) {
        btnRefreshHorarios.addEventListener("click", () => loadHorarios(true));
    }

    // --- NAVEGACIÓN ---
    function activateSection(sectionName) {
        navButtons.forEach((btn) => {
            btn.classList.toggle("is-active", btn.dataset.section === sectionName);
        });

        sections.forEach((sec) => {
            sec.classList.toggle("is-active", sec.id === `section-${sectionName}`);
        });

        hideFeedback();

        if (sectionName === "salas") loadSalas(false);
        if (sectionName === "reservas") {
            loadReservas(false);
            loadSalas(false);
            loadEmpleados(false);
            loadHorarios(false);
        }
        if (sectionName === "empleados") loadEmpleados(false);
        if (sectionName === "horarios") loadHorarios(false);
    }

    navButtons.forEach((btn) => {
        btn.addEventListener("click", () => activateSection(btn.dataset.section));
    });

    // Carga inicial
    loadSalas(false);
    loadReservas(false);
    loadEmpleados(false);
    loadHorarios(false);
});