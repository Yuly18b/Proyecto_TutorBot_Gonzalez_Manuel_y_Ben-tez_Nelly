# TutorBot – Sistema de Asesorías Académicas

Prototipo estático para **CampusLands**: portal del estudiante y panel de coordinación académica con datos locales de demostración. La automatización real del repositorio corre por separado en **n8n + Docker + Google Sheets + Telegram**.

El prototipo no lee ni escribe directamente en Google Sheets y el workflow `TutorBot.json` no incluye un nodo Webhook HTTP para recibir solicitudes del formulario.

## 1. Alcance del proyecto

TutorBot permite:

- Consultar un catálogo de materias y sus tutores activos.
- Elegir una fecha y una franja libre de una hora.
- Solicitar una tutoría con datos del estudiante y tema a reforzar.
- Enviar la solicitud como JSON a una URL de prueba configurable (no al workflow actual sin agregar un nodo Webhook).
- Generar un enlace de Telegram a partir de un ID existente de `TUTORIAS`; la página valida el formato y n8n confirma si el registro existe.
- Consultar tutorías por ID o usuario de Telegram.
- Revisar métricas, filtros, trazabilidad, tutores y disponibilidad.
- Guardar la configuración de integración y probar el webhook en vivo.

No requiere frameworks, instalación de paquetes ni proceso de compilación.

## 2. Estructura entregada

```text
tutorbot/
├── index.html          # Estructura semántica; sin CSS ni JavaScript embebidos
├── css/
│   └── styles.css      # Diseño completo, adaptable a móvil y escritorio
├── js/
│   ├── data.js         # MATERIAS, TUTORES, DISPONIBILIDAD, TUTORIAS y SESSIONS
│   ├── webhook.js      # n8n, validación de URL y deep links de Telegram
│   └── app.js          # Vistas, eventos, validaciones, persistencia y estado
└── README.md           # Documentación, rúbricas y despliegue
```

## 3. Ejecutar localmente

Los módulos JavaScript deben servirse por HTTP; no abras `index.html` con doble clic (`file://`). En PowerShell, desde la raíz del repositorio:

```powershell
py -m http.server 8080 --directory web
```

Abre `http://localhost:8080`.

## 4. Datos y modelos de Google Sheets

Los registros incluidos son **datos de demostración inventados**. Reflejan las hojas que n8n puede leer o actualizar; todavía no constituyen una sincronización en tiempo real con Google Sheets.

### TUTORES

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | texto | Identificador único del tutor |
| `nombre` | texto | Nombre completo |
| `email` | texto | Correo institucional |
| `telegram` | texto | Usuario con `@` |
| `materias` | arreglo | IDs de materias que puede orientar |
| `activo` | booleano | Define si aparece en la asignación |

### DISPONIBILIDAD

| Campo | Tipo | Descripción |
|---|---|---|
| `tutorId` | texto | Relación con `TUTORES.id` |
| `dia` | número | 0=domingo, 1=lunes, …, 6=sábado |
| `inicio` | texto | Hora inicial `HH:mm` |
| `fin` | texto | Hora final `HH:mm` |

### TUTORIAS

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | texto | Código único `TB-…` |
| `estudiante`, `email`, `telegram` | texto | Datos de contacto y trazabilidad |
| `materiaId` | texto | Relación con la materia |
| `fecha`, `hora` | texto | Franja solicitada |
| `tutorId` | texto o `null` | Tutor asignado |
| `estado` | texto | Solicitada, Asignada, Confirmada o Finalizada |
| `creada` | texto | Fecha de registro |
| `minutosAsignacion` | número o `null` | Métrica de rapidez |

### SESSIONS

| Campo | Tipo | Descripción |
|---|---|---|
| `sessionId` | texto | Identificador de sesión |
| `tutoriaId` | texto | Relación con `TUTORIAS.id` |
| `telegram`, `chatId` | texto | Referencias de la conversación |
| `canal` | texto | Canal de atención |
| `ultimoEvento` | texto | Última acción del flujo |
| `actualizada` | fecha ISO | Marca de la última actualización |

`SESSIONS` se entrega como modelo para n8n. No se renderiza en el portal porque un `chatId` real es información privada y no debe exponerse en JavaScript público.

## 5. Configuración de n8n

1. Abre **Coordinación → Configuración n8n**.
2. Pega la URL de un nodo **Webhook** configurado con método `POST`.
3. Escribe el usuario del bot sin `@`.
4. Pulsa **Guardar configuración**.
5. Pulsa **Enviar prueba en vivo** y revisa el código HTTP y la respuesta.

Esta función solo prueba la URL que configures. El workflow `TutorBot.json` actual no tiene un nodo Webhook y no puede recibir la solicitud web sin ampliarlo.

Evento de prueba:

```json
{
  "evento": "prueba",
  "origen": "TutorBot Coordinación",
  "enviado": "2026-11-27T18:00:00.000Z"
}
```

Evento de solicitud:

```json
{
  "evento": "nueva_tutoria",
  "id": "TB-123456",
  "estudiante": "María Gómez",
  "email": "maria@campus.edu",
  "telegram": "@mariag",
  "materiaId": "MAT101",
  "materia": "Cálculo Diferencial",
  "fecha": "2026-11-30",
  "hora": "10:00",
  "tutorId": null,
  "tutorSugeridoId": "T01",
  "estado": "Solicitada",
  "creada": "2026-11-27",
  "minutosAsignacion": null,
  "notas": "Necesito reforzar derivadas."
}
```

### Flujo recomendado en n8n

```text
Webhook
  → Validar campos
  → Google Sheets: Append TUTORIAS
  → Consultar TUTORES y DISPONIBILIDAD
  → Asignar tutor / actualizar TUTORIAS
  → Crear o actualizar SESSIONS
  → Telegram: Send Message
  → Respond to Webhook
```

Responde con HTTP 2xx para que el portal registre la solicitud como enviada. Para pruebas con el modo **Test URL** de n8n, ejecuta manualmente el flujo antes de enviar desde la página.

### CORS y seguridad

Esta entrega estática llama al webhook directamente desde el navegador. n8n debe permitir el origen del sitio mediante CORS; de lo contrario, el navegador bloqueará la llamada aunque el webhook funcione en Postman.

Para producción se recomienda:

- Interponer una función o proxy de servidor entre el portal y n8n.
- No incluir tokens, credenciales de Google ni tokens de Telegram en estos archivos.
- Proteger el panel de coordinación con autenticación y autorización.
- Validar nuevamente todos los campos en n8n y aplicar límites de solicitudes.
- Usar HTTPS; una página HTTPS no puede llamar a un webhook HTTP.

## 6. Deep link de Telegram

El enlace se construye en `js/webhook.js`:

```text
https://t.me/USUARIO_DEL_BOT?start=ID_TUTORIA
```

Ejemplo:

```text
https://t.me/micochinabot?start=TUT-12345
```

El usuario predeterminado es `micochinabot`. En **Seguimiento**, ingresa un ID real de `TUTORIAS` para generar `https://t.me/micochinabot?start=<ID_TUTORIA>`. La web valida que el payload tenga entre 1 y 64 caracteres alfanuméricos, `-` o `_`, pero no puede comprobar el registro porque no lee Sheets. El workflow acepta `/start` sin argumento para mostrar el menú y `/start <ID_TUTORIA>` para consultar la fila coincidente; guarda el ID consultado en `SESSIONS.datos_parciales`. Las solicitudes de la demostración se guardan en el navegador y no se agregan automáticamente a `TUTORIAS`; por eso su botón abre el menú y no crea un deep link a un ID inexistente.

## 7. Persistencia local

| Clave de `localStorage` | Contenido |
|---|---|
| `tutorbot-settings` | URL del webhook y usuario del bot |
| `tutorbot-solicitudes` | Solicitudes creadas desde ese navegador |

La información es independiente por navegador y dispositivo. No es una base de datos compartida. Las nuevas solicitudes aparecen en la consulta de estado y en el panel del mismo navegador.

Si no hay webhook configurado, la solicitud se guarda localmente y la interfaz lo indica. Si el webhook está configurado pero falla, no se guarda como enviada.

## 8. Despliegue

Publica el contenido de la carpeta `tutorbot` en cualquier hosting estático.

### Netlify

1. Crea un sitio nuevo y arrastra la carpeta `tutorbot`.
2. No se requiere comando de build ni directorio de salida.
3. Verifica que la URL final use HTTPS y configura ese origen en CORS.

### Vercel

1. Importa la carpeta como proyecto.
2. Selecciona **Other** como framework.
3. Deja vacío el comando de build y usa la raíz como directorio de salida.

### GitHub Pages

1. Sube los archivos a un repositorio.
2. En **Settings → Pages**, publica desde la rama principal y la raíz.
3. Como los recursos usan rutas relativas (`./css`, `./js`), funcionan también en un subdirectorio.

Después del despliegue, prueba una solicitud real y un deep link. No uses credenciales productivas en datos de demostración.

## 9. Matriz de verificación y rúbricas CampusLands

| Criterio | Evidencia en la entrega | Verificación sugerida |
|---|---|---|
| Estructura HTML limpia | `index.html` semántico, sin estilos ni scripts embebidos | Validar consola sin errores y navegación por teclado |
| CSS completo y adaptable | `css/styles.css` | Probar 360 px, 768 px y escritorio |
| Modelado de datos | `js/data.js` con cuatro hojas y funciones de consulta | Revisar relaciones por IDs y estados |
| Gestión de estado y eventos | `js/app.js` | Seleccionar materia, fecha, franja y filtros |
| Integración n8n | `js/webhook.js` y panel de prueba | Enviar evento y comprobar HTTP 2xx |
| Integración Telegram | Deep link con un ID escrito desde `TUTORIAS` | Abrir el enlace y comprobar el ID en Sheets |
| Trazabilidad | Tabla con estudiante, tutor, fecha, asignación y estado | Filtrar por cada estado y buscar por ID |
| Métricas académicas | Asignación ≤30 min, totales, tutores y materias críticas | Comparar valores con los datos de muestra |
| Documentación | Este README | Ejecutar desde cero siguiendo las instrucciones |
| Despliegue estático | Sin dependencias ni build | Publicar y repetir el flujo principal |

## 10. Lista de aceptación

- [ ] El catálogo muestra materias y tutores activos.
- [ ] Una materia sin tutor activo se identifica correctamente.
- [ ] Las franjas ocupadas no aparecen como disponibles.
- [ ] El formulario valida nombre, correo, Telegram, fecha y hora.
- [ ] n8n recibe el evento `nueva_tutoria` con el tutor sugerido.
- [ ] El deep link usa un ID que existe en `TUTORIAS`.
- [ ] La consulta encuentra resultados por ID y por Telegram.
- [ ] Los filtros y la búsqueda actualizan la tabla.
- [ ] Las hojas TUTORES y DISPONIBILIDAD se visualizan en coordinación.
- [ ] La prueba del webhook muestra respuesta o error de manera visible.
- [ ] La página funciona en móvil y escritorio.

## 11. Límites de esta entrega

- Los datos iniciales son de muestra; no se leen automáticamente desde Google Sheets.
- La asignación definitiva, confirmaciones y recordatorios pertenecen al workflow de n8n.
- La consulta de estado combina datos de muestra y solicitudes locales, no una base central.
- El panel no incluye autenticación y no debe usarse como panel administrativo público sin protección adicional.
- El envío directo depende de CORS; un proxy de servidor es la opción recomendada para producción.
