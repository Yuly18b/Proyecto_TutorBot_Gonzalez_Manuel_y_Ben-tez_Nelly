import {
  DIAS,
  DISPONIBILIDAD,
  ESTADOS,
  MATERIAS,
  TUTORES,
  TUTORIAS,
  fechaLocal,
  formatearFecha,
  franjasLibres,
  materiaNombre,
  metricas,
  toISO,
  tutorNombre,
  tutoresDeMateria,
} from "./data.js";
import {
  botUsernameValido,
  enviarWebhook,
  normalizarBotUsername,
  telegramDeepLink,
  telegramUrl,
  webhookUrlValida,
} from "./webhook.js";

const SETTINGS_KEY = "tutorbot-settings";
const REQUESTS_KEY = "tutorbot-solicitudes";
const DEFAULT_SETTINGS = { webhookUrl: "", botUsername: "micochinabot" };
const LEGACY_BOT_USERNAMES = ["TutorBotCampusBot", "diablitouwubot"];

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function leerJSON(key, fallback) {
  try {
    const valor = JSON.parse(localStorage.getItem(key) ?? "null");
    return valor ?? fallback;
  } catch {
    return fallback;
  }
}

const settingsGuardados = leerJSON(SETTINGS_KEY, {});
const solicitudesGuardadas = leerJSON(REQUESTS_KEY, []);
const botUsernameGuardado = normalizarBotUsername(settingsGuardados.botUsername);
const state = {
  settings: {
    webhookUrl: typeof settingsGuardados.webhookUrl === "string" ? settingsGuardados.webhookUrl : "",
    botUsername: botUsernameValido(botUsernameGuardado) && !LEGACY_BOT_USERNAMES.includes(botUsernameGuardado) ? botUsernameGuardado : DEFAULT_SETTINGS.botUsername,
  },
  solicitudes: Array.isArray(solicitudesGuardadas) ? solicitudesGuardadas.filter((item) => item && typeof item.id === "string") : [],
  view: location.hash === "#coordinacion" ? "coordinacion" : "portal",
  tab: "tutorias",
  materiaId: MATERIAS[0].id,
  fecha: "",
  hora: "",
  filtro: "Todas",
  busqueda: "",
  resultados: null,
  log: [],
};

let avisoTimeout;

function escapeHTML(valor) {
  return String(valor ?? "").replace(/[&<>'"]/g, (caracter) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "'": "&#39;",
    '"': "&quot;",
  })[caracter]);
}

function avisar(mensaje) {
  const aviso = $("#aviso");
  aviso.textContent = mensaje;
  aviso.hidden = false;
  clearTimeout(avisoTimeout);
  avisoTimeout = setTimeout(() => { aviso.hidden = true; }, 4500);
}

function badge(estado) {
  const clase = ESTADOS.includes(estado) ? estado.toLowerCase() : "solicitada";
  return `<span class="badge badge-${clase}">${escapeHTML(estado)}</span>`;
}

function todasLasTutorias() {
  return [...state.solicitudes, ...TUTORIAS];
}

function guardarSolicitud(tutoria) {
  state.solicitudes = [tutoria, ...state.solicitudes];
  localStorage.setItem(REQUESTS_KEY, JSON.stringify(state.solicitudes));
}

function cambiarVista(view, actualizarHash = true) {
  state.view = view;
  $$('[data-view]').forEach((section) => { section.hidden = section.dataset.view !== view; });
  $$('[data-view-target]').forEach((button) => {
    const activo = button.dataset.viewTarget === view;
    button.classList.toggle("is-active", activo && button.classList.contains("nav-link"));
    if (button.classList.contains("nav-link")) {
      if (activo) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    }
  });
  if (actualizarHash) history.replaceState(null, "", view === "coordinacion" ? "#coordinacion" : "#portal");
  window.scrollTo({ top: 0, behavior: "instant" });
}

function renderCatalogo() {
  $("#catalogo").innerHTML = MATERIAS.map((materia) => {
    const tutores = tutoresDeMateria(materia.id);
    const seleccionada = state.materiaId === materia.id;
    const listaTutores = tutores.length
      ? escapeHTML(tutores.map((tutor) => tutor.nombre).join(", "))
      : '<span class="no-tutors">Sin tutores activos</span>';
    return `
      <button class="subject-card${seleccionada ? " is-selected" : ""}" type="button" data-materia="${escapeHTML(materia.id)}" aria-pressed="${seleccionada}">
        <span class="subject-code"><span>${escapeHTML(materia.id)} · ${escapeHTML(materia.area)}</span>${seleccionada ? '<span class="selected-label">Seleccionada</span>' : ""}</span>
        <h3>${escapeHTML(materia.nombre)}</h3>
        <p class="subject-description">${escapeHTML(materia.descripcion)}</p>
        <p class="subject-tutors"><strong>Tutores asociados</strong>${listaTutores}</p>
      </button>`;
  }).join("");
}

function renderMaterias() {
  $("#materia").innerHTML = MATERIAS.map((materia) => `<option value="${escapeHTML(materia.id)}"${materia.id === state.materiaId ? " selected" : ""}>${escapeHTML(materia.nombre)}</option>`).join("");
}

function franjasActuales() {
  return state.fecha ? franjasLibres(state.materiaId, fechaLocal(state.fecha), todasLasTutorias()) : [];
}

function renderFranjas() {
  const contenedor = $("#franjas");
  if (!state.fecha) {
    contenedor.innerHTML = '<p class="empty-message">Selecciona una fecha para consultar los horarios.</p>';
  } else {
    const franjas = franjasActuales();
    if (state.hora && !franjas.some((franja) => franja.hora === state.hora)) state.hora = "";
    contenedor.innerHTML = franjas.length
      ? franjas.map((franja) => `<button class="slot${state.hora === franja.hora ? " is-selected" : ""}" type="button" data-hora="${escapeHTML(franja.hora)}" title="Tutor sugerido: ${escapeHTML(tutorNombre(franja.tutorId))}" aria-pressed="${state.hora === franja.hora}">${escapeHTML(franja.hora)}</button>`).join("")
      : '<p class="empty-message">No hay franjas libres ese día. Prueba otra fecha.</p>';
  }
  renderResumen();
}

function renderResumen() {
  const partes = [materiaNombre(state.materiaId)];
  if (state.fecha) partes.push(formatearFecha(state.fecha));
  if (state.hora) partes.push(state.hora);
  $("#resumen-solicitud").textContent = partes.join(" · ");
}

function seleccionarMateria(materiaId, irAFormulario = false) {
  if (!MATERIAS.some((materia) => materia.id === materiaId)) return;
  state.materiaId = materiaId;
  state.hora = "";
  $("#materia").value = materiaId;
  $("#error-horario").textContent = "";
  renderCatalogo();
  renderFranjas();
  if (irAFormulario) $("#solicitar").scrollIntoView({ behavior: "smooth", block: "start" });
}

function limpiarErrores() {
  ["nombre", "email", "telegram"].forEach((campo) => {
    $(`#error-${campo}`).textContent = "";
    $(`#${campo}`).removeAttribute("aria-invalid");
  });
  $("#error-horario").textContent = "";
  $("#estado-envio").textContent = "";
  $("#estado-envio").className = "form-status";
}

function validarSolicitud() {
  limpiarErrores();
  const datos = {
    nombre: $("#nombre").value.trim(),
    email: $("#email").value.trim(),
    telegram: $("#telegram").value.trim(),
    notas: $("#notas").value.trim(),
  };
  const errores = {};
  if (datos.nombre.length < 2 || datos.nombre.length > 100) errores.nombre = "Ingresa tu nombre completo (mínimo 2 caracteres).";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.email) || datos.email.length > 255) errores.email = "Ingresa un correo válido.";
  if (!/^@?[A-Za-z0-9_]{5,32}$/.test(datos.telegram)) errores.telegram = "Usa de 5 a 32 letras, números o guion bajo.";
  if (!state.fecha || !state.hora) errores.horario = "Selecciona una fecha y una franja horaria.";
  if (state.fecha && state.fecha < toISO(new Date())) errores.horario = "La fecha debe ser hoy o posterior.";

  Object.entries(errores).forEach(([campo, mensaje]) => {
    $(`#error-${campo}`).textContent = mensaje;
    if (campo !== "horario") $(`#${campo}`).setAttribute("aria-invalid", "true");
  });

  return { valido: Object.keys(errores).length === 0, datos };
}

async function enviarSolicitud(event) {
  event.preventDefault();
  const { valido, datos } = validarSolicitud();
  if (!valido) return;

  const franja = franjasActuales().find((item) => item.hora === state.hora);
  if (!franja) {
    state.hora = "";
    $("#error-horario").textContent = "La franja acaba de ocuparse. Selecciona otra.";
    renderFranjas();
    return;
  }

  const boton = $("#enviar-solicitud");
  const status = $("#estado-envio");
  boton.disabled = true;
  boton.textContent = "Enviando…";
  status.textContent = "Procesando la solicitud…";

  const tutoria = {
    id: `TUT-${Date.now().toString().slice(-5)}`,
    estudiante: datos.nombre,
    email: datos.email,
    telegram: datos.telegram.startsWith("@") ? datos.telegram : `@${datos.telegram}`,
    materiaId: state.materiaId,
    fecha: state.fecha,
    hora: state.hora,
    tutorId: null,
    estado: "Solicitada",
    creada: toISO(new Date()),
    minutosAsignacion: null,
  };
  const payload = {
    evento: "nueva_tutoria",
    ...tutoria,
    materia: materiaNombre(tutoria.materiaId),
    tutorSugeridoId: franja.tutorId,
    notas: datos.notas,
  };

  try {
    if (state.settings.webhookUrl) {
      const resultado = await enviarWebhook(state.settings.webhookUrl, payload);
      if (!resultado.ok) {
        status.className = "form-status is-error";
        status.textContent = `No se envió la solicitud (${resultado.status || "sin respuesta"}). ${resultado.body}`;
        return;
      }
    }

    guardarSolicitud(tutoria);
    $("#form-solicitud").reset();
    state.hora = "";
    $("#solicitud-exitosa").hidden = false;
    $("#solicitud-id").textContent = `ID ${tutoria.id}`;
    $("#continuar-telegram").href = telegramUrl(state.settings.botUsername);
    status.className = "form-status is-success";
    status.textContent = state.settings.webhookUrl
      ? "Solicitud enviada a coordinación y guardada en este dispositivo."
      : "Solicitud guardada en este dispositivo. Configura el webhook para enviarla a n8n.";
    renderFranjas();
    renderMetricas();
    renderFiltros();
    renderTablaTutorias();
  } catch {
    status.className = "form-status is-error";
    status.textContent = "No fue posible guardar la solicitud. Revisa el almacenamiento del navegador.";
  } finally {
    boton.disabled = false;
    boton.textContent = "Enviar solicitud";
  }
}

function consultarEstado(event) {
  event.preventDefault();
  const termino = $("#consulta").value.trim().toLowerCase().replace(/^@/, "");
  if (!termino) {
    state.resultados = [];
  } else {
    state.resultados = todasLasTutorias().filter((tutoria) =>
      tutoria.id.toLowerCase() === termino || tutoria.telegram.toLowerCase().replace(/^@/, "") === termino,
    );
  }
  renderResultados();
}

function prepararDeepLink(event) {
  event.preventDefault();
  const input = $("#deep-link-id");
  const status = $("#deep-link-status");
  const link = $("#deep-link-open");
  const id = input.value.trim();

  input.removeAttribute("aria-invalid");
  link.hidden = true;
  status.className = "form-status";
  status.textContent = "";

  if (!id) {
    input.setAttribute("aria-invalid", "true");
    status.classList.add("is-error");
    status.textContent = "Ingresa un ID existente de la hoja TUTORIAS.";
    return;
  }

  try {
    link.href = telegramDeepLink(state.settings.botUsername, id);
    link.hidden = false;
    status.classList.add("is-success");
    status.textContent = `Enlace listo para ${id}. n8n verificará que la tutoría exista en TUTORIAS.`;
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    input.setAttribute("aria-invalid", "true");
    status.classList.add("is-error");
    status.textContent = "El ID no es válido. Usa de 1 a 64 letras, números, guiones o guiones bajos.";
  }
}

function renderResultados() {
  const contenedor = $("#resultados-consulta");
  if (state.resultados === null) {
    contenedor.innerHTML = "";
    return;
  }
  contenedor.innerHTML = state.resultados.length
    ? state.resultados.map((tutoria) => `
      <article class="result-item">
        <div>
          <p class="result-title">${escapeHTML(tutoria.id)} · ${escapeHTML(materiaNombre(tutoria.materiaId))}</p>
          <p class="result-meta">${escapeHTML(tutoria.fecha)} ${escapeHTML(tutoria.hora)} · Tutor: ${escapeHTML(tutorNombre(tutoria.tutorId))}</p>
        </div>
        ${badge(tutoria.estado)}
      </article>`).join("")
    : '<p class="empty-message">No encontramos tutorías con ese dato.</p>';
}

function renderMetricas() {
  const datos = metricas(todasLasTutorias());
  $("#metrica-rapida").textContent = `${datos.tasaRapida}%`;
  $("#metrica-total").textContent = datos.total;
  $("#metrica-tutores").textContent = datos.tutoresActivos;
  $("#metrica-criticas").textContent = datos.criticas.length;
  $("#detalle-criticas").textContent = datos.criticas.length ? datos.criticas.map((materia) => materia.nombre).join(", ") : "Sin alertas";
  $("#detalle-criticas").title = datos.criticas.map((materia) => materia.nombre).join(", ");
}

function renderFiltros() {
  const lista = todasLasTutorias();
  $("#filtros-estado").innerHTML = ["Todas", ...ESTADOS].map((estado) => {
    const cantidad = estado === "Todas" ? lista.length : lista.filter((tutoria) => tutoria.estado === estado).length;
    return `<button class="filter-button${state.filtro === estado ? " is-active" : ""}" type="button" data-estado="${estado}" aria-pressed="${state.filtro === estado}">${estado}<span>(${cantidad})</span></button>`;
  }).join("");
}

function renderTablaTutorias() {
  const busqueda = state.busqueda.toLowerCase();
  const filas = todasLasTutorias().filter((tutoria) => {
    const coincideEstado = state.filtro === "Todas" || tutoria.estado === state.filtro;
    const texto = `${tutoria.id} ${tutoria.estudiante} ${tutoria.telegram} ${tutorNombre(tutoria.tutorId)} ${materiaNombre(tutoria.materiaId)}`.toLowerCase();
    return coincideEstado && texto.includes(busqueda);
  });

  $("#tabla-tutorias").innerHTML = filas.length ? filas.map((tutoria) => `
    <tr>
      <td class="cell-id">${escapeHTML(tutoria.id)}</td>
      <td><span class="cell-title">${escapeHTML(tutoria.estudiante)}</span><span class="cell-subtitle">${escapeHTML(tutoria.telegram)} · creada ${escapeHTML(tutoria.creada)}</span></td>
      <td>${escapeHTML(materiaNombre(tutoria.materiaId))}</td>
      <td class="cell-date">${escapeHTML(tutoria.fecha)} ${escapeHTML(tutoria.hora)}</td>
      <td class="${tutoria.tutorId ? "" : "cell-empty"}">${escapeHTML(tutorNombre(tutoria.tutorId))}</td>
      <td>${tutoria.minutosAsignacion !== null ? `${escapeHTML(tutoria.minutosAsignacion)} min` : "—"}</td>
      <td>${badge(tutoria.estado)}</td>
    </tr>`).join("") : '<tr><td class="empty-row" colspan="7">Sin resultados para los filtros seleccionados.</td></tr>';
}

function renderTutores() {
  $("#tabla-tutores").innerHTML = TUTORES.map((tutor) => `
    <tr>
      <td class="cell-id">${escapeHTML(tutor.id)}</td>
      <td><span class="cell-title">${escapeHTML(tutor.nombre)}</span><span class="cell-subtitle">${escapeHTML(tutor.email)}</span></td>
      <td>${escapeHTML(tutor.telegram)}</td>
      <td>${escapeHTML(tutor.materias.map(materiaNombre).join(", "))}</td>
      <td>${tutor.activo ? badge("Confirmada").replace("Confirmada", "Activo") : badge("Finalizada").replace("Finalizada", "Inactivo")}</td>
    </tr>`).join("");

  $("#tabla-disponibilidad").innerHTML = DISPONIBILIDAD.map((bloque) => `
    <tr><td>${escapeHTML(tutorNombre(bloque.tutorId))}</td><td>${escapeHTML(DIAS[bloque.dia] ?? "")}</td><td>${escapeHTML(bloque.inicio)}</td><td>${escapeHTML(bloque.fin)}</td></tr>`).join("");

  const celdas = ['<div></div>', ...[1, 2, 3, 4, 5].map((dia) => `<div class="coverage-heading">${DIAS[dia]}</div>`)];
  for (const tutor of TUTORES) {
    celdas.push(`<div class="coverage-name">${escapeHTML(tutor.nombre)}</div>`);
    for (const dia of [1, 2, 3, 4, 5]) {
      const bloques = DISPONIBILIDAD.filter((item) => item.tutorId === tutor.id && item.dia === dia);
      const texto = bloques.length ? bloques.map((item) => `${item.inicio}–${item.fin}`).join(" ") : "—";
      celdas.push(`<div class="coverage-cell${bloques.length ? " has-time" : ""}${!tutor.activo && bloques.length ? " is-inactive" : ""}">${escapeHTML(texto)}</div>`);
    }
  }
  $("#cobertura").innerHTML = celdas.join("");
  const sinTutor = MATERIAS.filter((materia) => tutoresDeMateria(materia.id).length === 0).map((materia) => materia.nombre);
  $("#materias-sin-tutor").textContent = `Materias sin tutor activo: ${sinTutor.join(", ") || "ninguna"}.`;
}

function cambiarTab(tab) {
  if (!["tutorias", "tutores", "config"].includes(tab)) return;
  state.tab = tab;
  $$('[data-tab]').forEach((button) => {
    const activo = button.dataset.tab === tab;
    button.classList.toggle("is-active", activo);
    button.setAttribute("aria-selected", String(activo));
    button.tabIndex = activo ? 0 : -1;
    $(`#panel-${button.dataset.tab}`).hidden = !activo;
  });
}

function actualizarVistaPrevia() {
  const bot = normalizarBotUsername($("#bot-username").value) || "bot";
  $("#deep-link-preview").textContent = `https://t.me/${bot}?start=ID_TUTORIA`;
}

function guardarConfiguracion(event) {
  event.preventDefault();
  const webhookUrl = $("#webhook-url").value.trim();
  const botUsername = normalizarBotUsername($("#bot-username").value);
  const status = $("#estado-config");

  if (webhookUrl && !webhookUrlValida(webhookUrl)) {
    status.className = "form-status is-error";
    status.textContent = "Ingresa una URL de webhook HTTP o HTTPS válida.";
    return;
  }
  if (!botUsernameValido(botUsername)) {
    status.className = "form-status is-error";
    status.textContent = "Ingresa un usuario de Telegram válido, sin @ ni enlaces.";
    return;
  }

  state.settings = { webhookUrl, botUsername };
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
    $("#bot-username").value = botUsername;
    $("#header-telegram").href = telegramUrl(botUsername);
    status.className = "form-status is-success";
    status.textContent = "Configuración guardada en este navegador.";
    avisar("Configuración de TutorBot guardada.");
  } catch {
    status.className = "form-status is-error";
    status.textContent = "El navegador no permitió guardar la configuración.";
  }
}

async function probarWebhook() {
  const url = $("#webhook-url").value.trim();
  const status = $("#estado-config");
  if (!webhookUrlValida(url)) {
    status.className = "form-status is-error";
    status.textContent = "Ingresa una URL válida antes de enviar la prueba.";
    return;
  }

  const boton = $("#probar-webhook");
  boton.disabled = true;
  boton.textContent = "Enviando…";
  status.className = "form-status";
  status.textContent = "Enviando evento de prueba a n8n…";
  const resultado = await enviarWebhook(url, {
    evento: "prueba",
    origen: "TutorBot Coordinación",
    enviado: new Date().toISOString(),
  });
  state.log.unshift({ at: new Date().toLocaleTimeString("es-CO"), ...resultado });
  state.log = state.log.slice(0, 10);
  renderLog();
  status.className = `form-status ${resultado.ok ? "is-success" : "is-error"}`;
  status.textContent = resultado.ok ? `n8n respondió correctamente (HTTP ${resultado.status}).` : `Falló el envío: ${resultado.body}`;
  boton.disabled = false;
  boton.textContent = "Enviar prueba en vivo";
}

function renderLog() {
  $("#registro-webhook").innerHTML = state.log.length ? state.log.map((item) => `
    <article class="log-item ${item.ok ? "is-ok" : "is-error"}">
      <p>${escapeHTML(item.at)} · HTTP ${escapeHTML(item.status || "—")}</p>
      <pre>${escapeHTML(item.body || "(sin cuerpo de respuesta)")}</pre>
    </article>`).join("") : '<p class="empty-message">Aún no has enviado pruebas.</p>';
}

function registrarEventos() {
  $$('[data-view-target]').forEach((button) => button.addEventListener("click", () => cambiarVista(button.dataset.viewTarget)));

  $("#catalogo").addEventListener("click", (event) => {
    const boton = event.target.closest("[data-materia]");
    if (boton) seleccionarMateria(boton.dataset.materia, true);
  });
  $("#materia").addEventListener("change", (event) => seleccionarMateria(event.target.value));
  $("#fecha").addEventListener("change", (event) => {
    state.fecha = event.target.value;
    state.hora = "";
    $("#error-horario").textContent = "";
    renderFranjas();
  });
  $("#franjas").addEventListener("click", (event) => {
    const boton = event.target.closest("[data-hora]");
    if (!boton) return;
    state.hora = boton.dataset.hora;
    $("#error-horario").textContent = "";
    renderFranjas();
  });
  $("#form-solicitud").addEventListener("submit", enviarSolicitud);
  $("#form-consulta").addEventListener("submit", consultarEstado);
  $("#form-deep-link").addEventListener("submit", prepararDeepLink);
  $("#deep-link-id").addEventListener("input", () => {
    $("#deep-link-open").hidden = true;
    $("#deep-link-status").textContent = "";
    $("#deep-link-status").className = "form-status";
    $("#deep-link-id").removeAttribute("aria-invalid");
  });

  $("#filtros-estado").addEventListener("click", (event) => {
    const boton = event.target.closest("[data-estado]");
    if (!boton) return;
    state.filtro = boton.dataset.estado;
    renderFiltros();
    renderTablaTutorias();
  });
  $("#buscar-tutorias").addEventListener("input", (event) => {
    state.busqueda = event.target.value.trim();
    renderTablaTutorias();
  });

  $$('[data-tab]').forEach((button) => {
    button.addEventListener("click", () => cambiarTab(button.dataset.tab));
    button.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const tabs = $$('[data-tab]');
      const actual = tabs.indexOf(button);
      const direccion = event.key === "ArrowRight" ? 1 : -1;
      const siguiente = tabs[(actual + direccion + tabs.length) % tabs.length];
      cambiarTab(siguiente.dataset.tab);
      siguiente.focus();
    });
  });

  $("#form-config").addEventListener("submit", guardarConfiguracion);
  $("#probar-webhook").addEventListener("click", probarWebhook);
  $("#bot-username").addEventListener("input", actualizarVistaPrevia);
}

function iniciar() {
  $("#fecha").min = toISO(new Date());
  $("#webhook-url").value = state.settings.webhookUrl;
  $("#bot-username").value = state.settings.botUsername;
  $("#header-telegram").href = telegramUrl(state.settings.botUsername);
  renderMaterias();
  renderCatalogo();
  renderFranjas();
  renderResultados();
  renderMetricas();
  renderFiltros();
  renderTablaTutorias();
  renderTutores();
  renderLog();
  actualizarVistaPrevia();
  registrarEventos();
  cambiarVista(state.view, false);
  cambiarTab(state.tab);
}

iniciar();
