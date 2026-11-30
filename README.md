# TutorBot — Sistema Automatizado de Asesorías Académicas

![Estado](https://img.shields.io/badge/Estado-Completado-brightgreen)
![Orquestación](https://img.shields.io/badge/Orquestación-n8n-orange)
![Interfaz](https://img.shields.io/badge/Interfaz-Telegram%20Bot-blue)
![Base de Datos](https://img.shields.io/badge/Base%20de%20Datos-Google%20Sheets-success)

**TutorBot** es una solución automatizada desarrollada en **n8n** que conecta a estudiantes con tutores académicos mediante una interfaz conversacional guiada (*Wizard*) en **Telegram** y una base de datos centralizada en **Google Sheets (`TutorBot_DB`)**. El sistema valida disponibilidad, sugiere fechas cercanas cuando no hay cupo exacto, asigna y cancela asesorías, libera horarios y mantiene trazabilidad completa de cada operación.

---

## Integrantes del Proyecto

* **Nelly Yulied Benítez Martínez** (`@Yuly18b`)
* **Manuel González**

---

## Arquitectura y Módulos del Sistema

El sistema está organizado en componentes claros que separan la interacción con el usuario, la lógica del flujo y la persistencia de datos:

1. **Interfaz Conversacional (Telegram Bot):**
   * Guía al estudiante paso a paso mediante opciones numéricas y comandos sencillos (`hola`, `menú`, `salir`, `/start`) sin necesidad de manuales.
   * Permite solicitar tutorías por materia y fecha, confirmar opciones disponibles o fechas sugeridas, y cancelar reservas usando su código (`TUT-XXXXX`).
2. **Motor de Automatización (`n8n` — `TutorBot` / `Cerebro_Wizard`):**
   * Lee el estado actual de `TUTORES`, `DISPONIBILIDAD`, `TUTORIAS` y `SESSIONS`.
   * Gestiona el flujo conversacional por usuario, valida horarios, sugiere fechas cercanas si no hay disponibilidad en la fecha solicitada, registra nuevas tutorías y procesa cancelaciones liberando el cupo correspondiente.
3. **Base de Datos (`TutorBot_DB` en Google Sheets):**
   * Almacena los datos operativos y el historial de sesiones y reservas en cuatro pestañas estructuradas.
4. **Interfaz Web Complementaria:**
   * Prototipo visual de portal y coordinación como apoyo complementario al flujo principal automatizado en Telegram + `n8n` + Google Sheets.

---

## Modelo de Datos (`TutorBot_DB`)

La hoja de cálculo **`TutorBot_DB`** está compuesta por cuatro pestañas:

| Hoja | Campos principales | Propósito en el sistema |
| :--- | :--- | :--- |
| **`TUTORES`** | `id_tutor`, `nombre`, `especialidad_materias`, `estado` | Catálogo de tutores, materias que imparten y su estado (`Activo`/`Inactivo`). |
| **`DISPONIBILIDAD`** | `id_dispo`, `id_tutor`, `dia_semana`, `hora_inicio`, `hora_fin`, `estado` | Franjas horarias por tutor y su disponibilidad (`Libre`/`Ocupado`). |
| **`TUTORIAS`** | `id_tutoria`, `id_estudiante`, `id_tutor`, `materia`, `fecha`, `hora`, `estado` | Historial de reservas y cambios de estado (`Asignada`, `Cancelada`, etc.). |
| **`SESSIONS`** | `telegram_user`, `pantalla_actual`, `paso_actual`, `datos_parciales` | Seguimiento del estado conversacional y datos temporales de cada usuario. |

---

## Trazabilidad y Escalabilidad

* **Trazabilidad total:** Cada acción queda registrada en las hojas de `TutorBot_DB` y en el historial de ejecuciones (*Executions*) de `n8n`. En `TUTORIAS` se conserva el historial completo de solicitudes, asignaciones y cancelaciones (por ejemplo, el cambio de estado de una reserva a `Cancelada`), mientras que `SESSIONS` registra los pasos y marcas de tiempo de cada interacción.
* **Escalabilidad:** La separación de entidades (`TUTORES`, `DISPONIBILIDAD`, `TUTORIAS`) y el control de sesiones por `telegram_user` en `SESSIONS` permiten atender múltiples usuarios de forma ordenada y añadir nuevos tutores o franjas horarias incorporando registros sin rehacer la estructura del flujo.

---

## Acceso a la Base de Datos (`TutorBot_DB`)

* **Enlace compartido de Google Sheets:** https://docs.google.com/spreadsheets/d/1qnV6B48Hc5-C8FhiSTTlaoi6_Ks5_G78KGjIIIu_wug/edit?usp=sharing
* **Permisos:** Compartido mediante enlace para consulta de estructura y registros.

---

## Estructura del Repositorio

```text
Proyecto_TutorBot_Gonzalez_Manuel_y_Ben-tez_Nelly/
├── TutorBot.json      # Exportación del flujo completo en n8n
└── README.md          # Documentación, instrucciones y evidencias del funcionamiento

```

## Instrucciones de Despliegue y Uso

1. Clonar o descargar el repositorio:

git clone https://github.com/Yuly18b/Proyecto_TutorBot_Gonzalez_Manuel_y_Ben-tez_Nelly.git

2. Importar el flujo en n8n:

Abre tu instancia de n8n, crea un nuevo workflow, entra al menú (...) ➔ Import from File y selecciona TutorBot.json.

3. Configurar credenciales:

Telegram API: Conecta el token del bot generado en @BotFather en los nodos de Telegram.

Google Sheets: Conecta tu cuenta de Google y selecciona la hoja TutorBot_DB en los nodos correspondientes.

4. Activar y probar:

Deja el flujo en estado activo/publicado en n8n y chatea con el bot en Telegram para probar solicitudes, sugerencias de fecha, cierre (salir) y cancelaciones.


## Capturas del Flujo y Evidencias


1. Flujo en n8n (Vista general y ejecución)
   

<img width="1920" height="1020" alt="flujo-n8n" src="https://github.com/user-attachments/assets/98f2fd89-2d43-4e01-b032-7fc8dd273099" />


<img width="1920" height="1020" alt="ejecucion-n8n" src="https://github.com/user-attachments/assets/4d9c1f0d-f868-4ae5-bf4c-1a918ed89143" />




2. Solicitud de tutoría, sugerencia de fechas y cierre en Telegram
   

<img width="1477" height="1020" alt="telegram-solicitud-tutoría" src="https://github.com/user-attachments/assets/1fdb8090-0709-4ade-a737-10211de150d2" />


<img width="1494" height="1020" alt="telegram-solicitud-fechas" src="https://github.com/user-attachments/assets/19f73a90-8ee9-415c-886b-b0d30bbb3eb3" />


<img width="1920" height="1020" alt="telegram-asignacion-salir 1" src="https://github.com/user-attachments/assets/21b3871e-4c5d-4475-a3f5-f106cff6d76d" />




3. Cancelación de tutoría en Telegram
   

<img width="1920" height="1020" alt="telegram-cancelacion" src="https://github.com/user-attachments/assets/f40caf3d-5318-4971-8780-efe6ad72dba7" />




4. Base de datos TutorBot_DB (TUTORES, DISPONIBILIDAD, TUTORIAS y SESSIONS)

   
<img width="982" height="974" alt="sheets-tutores" src="https://github.com/user-attachments/assets/0db823d4-b7ca-4053-bb86-b322218305cb" />

<img width="1077" height="984" alt="sheets-disponibilidad" src="https://github.com/user-attachments/assets/d65edc37-aef7-41a3-816b-bdbc257b63d9" />

<img width="1207" height="964" alt="sheets-tutorias" src="https://github.com/user-attachments/assets/cef3a8b3-324b-4d0c-afa1-c7270302b98f" />

<img width="1175" height="974" alt="sheets-sessions" src="https://github.com/user-attachments/assets/7b141957-4352-48c7-a481-ed69ff39c793" />

## Importación y configuración en n8n

1. En n8n, importa `TutorBot.json` desde **Import from File**.
2. Configura una credencial **Telegram API** con el token del bot y asígnala a los nodos de Telegram.
3. Configura **Google Sheets OAuth2**, conecta la cuenta con acceso a `TutorBot_DB` y selecciónala en los nodos de Google Sheets.
4. Guarda y activa el flujo. Comprueba que las credenciales y la hoja estén disponibles antes de probar el bot.

## Integrantes

* Manuel Esteban Gonzalez Abril
* Nelly Benítez

## Arquitectura y flujo de datos

El diagrama refleja las conexiones de `TutorBot.json`. En cada mensaje, n8n lee las cuatro pestañas, combina sus filas, procesa el estado del Wizard, persiste la sesión y responde al chat que inició la interacción.

```mermaid
flowchart TD
    Estudiante[Estudiante] -->|mensaje| Telegram[Bot de Telegram]
    Telegram --> Trigger[Telegram Trigger en n8n]

    subgraph Sheets["Google Sheets: TutorBot_DB"]
        T[TUTORES]
        D[DISPONIBILIDAD]
        S[SESSIONS]
        R[TUTORIAS]
    end

    Trigger -->|lectura| T
    Trigger -->|lectura| D
    Trigger -->|lectura| S
    Trigger -->|lectura| R
    T --> Merge[Merge de resultados]
    D --> Merge
    S --> Merge
    R --> Merge
    Merge --> Wizard[Cerebro_Wizard]

    Wizard -->|agrega o conserva estado| S
    Wizard --> Valida{¿Hay cupo libre<br/>para materia y día?}
    Valida -->|sí: muestra opciones| Estudiante
    Valida -->|no| Sugerencias[Busca hasta tres fechas cercanas]
    Sugerencias -->|responde con alternativas| Telegram
    Estudiante -->|selecciona opción| Wizard
    Wizard -->|reserva Asignada<br/>y cupo Ocupado| R
    Wizard -->|actualiza disponibilidad| D
    Wizard -->|código de cancelación| Cancelar[Valida código de tutoría]
    Cancelar -->|estado Cancelada| R
    Cancelar -->|libera cupo| D
    Wizard -->|mensaje de respuesta| Telegram
    Telegram --> Estudiante

    Wizard -.->|no configurada en TutorBot.json| Tutor[Notificación automática al tutor]
```

> **Alcance del flujo exportado:** las respuestas de Telegram se envían al estudiante. El nodo `TutorBot.json` no implementa una notificación automática al tutor; el recuadro discontinuo señala una integración pendiente, no una función activa.

## Diccionario de datos de `TutorBot_DB`

Los tipos son convenciones de uso del workflow; Google Sheets no impone por sí mismo estas restricciones. Los nombres de pestaña se muestran tal como aparecen en el JSON.

### `TUTORES`

| Columna | Tipo / valores | Restricciones y función |
| :--- | :--- | :--- |
| `id_tutor` | Texto | Identifica al tutor y permite relacionarlo con disponibilidad y tutorías. |
| `nombre` | Texto | Nombre presentado en las opciones de reserva. |
| `especialidad_materias` | Texto | Materia(s) usadas para emparejar tutores con la solicitud. |
| `estado` | `Activo` / `Inactivo` | El flujo considera elegibles los tutores con estado `Activo` o vacío. |

### `DISPONIBILIDAD`

| Columna | Tipo / valores | Restricciones y función |
| :--- | :--- | :--- |
| `id_dispo` | Texto | Identifica la fila de disponibilidad que se actualiza al reservar o cancelar. |
| `id_tutor` | Texto | Relación lógica con `TUTORES.id_tutor`. |
| `dia_semana` | Texto | Día en español; se compara con el día de la fecha elegida. |
| `hora_inicio` | Texto, preferible `HH:mm` | Inicio del horario que se ofrece. |
| `hora_fin` | Texto, preferible `HH:mm` | Fin del horario mostrado al estudiante. |
| `estado` | `Libre` / `Ocupado` | Los cupos ocupados se excluyen y el seleccionado se marca ocupado. El mapeo de actualización del JSON usa `estado ` con un espacio final: verifica que el encabezado real coincida. |

### `TUTORIAS`

| Columna | Tipo / valores | Restricciones y función |
| :--- | :--- | :--- |
| `id_tutoria` | Texto, `TUT-` + sufijo numérico | Código generado al reservar; el sufijo toma cinco dígitos de `Date.now()` y no garantiza unicidad. |
| `id_estudiante` | Texto (ID de Telegram) | Identifica al estudiante que reservó. |
| `id_tutor` | Texto | Identifica al tutor seleccionado. |
| `materia` | Texto | Materia solicitada en el Wizard. |
| `fecha` | Texto `AAAA-MM-DD` | Fecha validada por el flujo. |
| `hora` | Texto, preferible `HH:mm` | Hora de inicio guardada al crear la tutoría. |
| `estado` | `Asignada` / `Cancelada` | Son los estados que escribe el JSON. `Solicitada`, `Confirmada` y `Finalizada` no se generan en el workflow actual. |

### `SESSIONS`

| Columna | Tipo / valores | Restricciones y función |
| :--- | :--- | :--- |
| `telegram_user` | Texto (ID de Telegram) | Clave de búsqueda de la sesión del usuario. |
| `pantalla_actual` | Texto; actualmente `SOLICITAR_TUTORIA` | Pantalla lógica del Wizard. |
| `paso_actual` | Texto | Estado conversacional: `ELEGIR_MATERIA`, `PEDIR_FECHA`, `CONFIRMAR_OPCION`, `CANCELAR_TUTORIA` o `CERRADA`. |
| `datos_parciales` | Texto con JSON | Conserva materia, fecha, opciones, sugerencias y marca de actividad entre mensajes. |

Para el detalle de transiciones, filtros y limitaciones, consulta [`docs/ESPECIFICACION_TECNICA.md`](docs/ESPECIFICACION_TECNICA.md).

## Despliegue y configuración en n8n

1. **Prepara Google Sheets.** Usa la hoja `TutorBot_DB` con las pestañas y encabezados documentados arriba. El ID de hoja referenciado actualmente por el JSON es `1qnV6B48Hc5-C8FhiSTTlaoi6_Ks5_G78KGjIIIu_wug`. Si haces una copia, selecciona el nuevo documento en cada nodo de Google Sheets.
2. **Importa el workflow.** En n8n, crea o abre un workflow y selecciona **Import from File** para cargar `TutorBot.json`.
3. **Configura Telegram.** Crea una credencial **Telegram Bot API** con el token del bot obtenido mediante `@BotFather`. Asígnala a `Telegram Trigger` y `Send a text message`.
4. **Configura Google Sheets.** Crea la credencial **Google Sheets OAuth2**, autoriza una cuenta con acceso a la hoja y selecciónala en todos los nodos de Google Sheets. Revisa el ID del documento, las cuatro pestañas y los encabezados, en particular `estado` en `DISPONIBILIDAD`.
5. **Habilita la recepción de mensajes.** Guarda y activa el workflow. `Telegram Trigger` escucha actualizaciones `message`; n8n administra el registro del trigger (webhook en una instancia accesible desde internet). Para una instancia autohospedada, configura su URL pública HTTPS según la guía de n8n. El JSON no contiene un nodo de polling independiente.
6. **Prueba antes de operar.** Envía `/start`, solicita una materia y una fecha disponible, y revisa las ejecuciones en n8n y las filas generadas en Sheets. No compartas el token del bot ni credenciales OAuth.

## Matriz de pruebas QA

Los resultados esperados siguientes se derivan de la inspección estática de `TutorBot.json`; son criterios para una prueba funcional, no evidencia de ejecuciones end-to-end en una instancia n8n con credenciales reales. Cada mensaje procesado agrega una fila de sesión.

| Caso | Entrada / precondición | Comportamiento esperado en n8n | Resultado esperado en `TutorBot_DB` |
| :--- | :--- | :--- | :--- |
| Inicio / registro inicial | Usuario nuevo envía `/start` o `hola`. | `Telegram Trigger` inicia el flujo; `Cerebro_Wizard` muestra materias y opciones de salir/cancelar. | Nueva fila en `SESSIONS` con `paso_actual=ELEGIR_MATERIA`; sin nueva tutoría ni cambio de disponibilidad. |
| Solicitud exitosa | Elegir materia, enviar fecha válida con una opción libre y responder con su número. | El Wizard presenta cupos y confirma la selección; el flujo responde con el código de tutoría. | Fila en `TUTORIAS` con `estado=Asignada` y fila correspondiente de `DISPONIBILIDAD` marcada `Ocupado`; nueva fila de sesión. |
| Fecha inválida | En `PEDIR_FECHA`, enviar una fecha imposible, por ejemplo `2026-02-30`. | `esFechaValida` la rechaza y pide el formato `AAAA-MM-DD`. | Sin nueva tutoría ni cambio de cupo; nueva sesión que permanece en `PEDIR_FECHA`. |
| Cupo ocupado / doble reserva secuencial | Solicitar una fecha cuyo cupo ya aparece como `Ocupado`. | El cupo no debe aparecer en las opciones; si no hay otros, se buscan fechas cercanas. | No se agrega tutoría para ese cupo y no se modifica su estado. **Límite:** dos confirmaciones simultáneas pueden usar opciones leídas antes de que se marque `Ocupado`; el flujo no bloquea ni revalida atómicamente. |
| Consulta de estado | Enviar una consulta como `estado TUT-12345`. | No existe una ruta de consulta por código; el flujo presenta el menú general en vez de devolver el estado. | No se actualiza `TUTORIAS` ni `DISPONIBILIDAD`; se agrega la fila de sesión del mensaje. |
| Cancelación válida | Elegir cancelar y enviar un código existente. | `Cerebro_Wizard` localiza el código, confirma la cancelación y el nodo IF permite actualizar las hojas. | `TUTORIAS.estado=Cancelada`; intenta dejar `DISPONIBILIDAD.estado=Libre`; nueva sesión. |
| Cancelación no encontrada | Elegir cancelar y enviar un código que no existe. | Informa que no encontró la tutoría y vuelve al menú. | Sin cambios en `TUTORIAS` ni `DISPONIBILIDAD`; nueva sesión. |

> Antes de marcar estos casos como **validados**, ejecútalos en una instancia de pruebas con credenciales y una copia de `TutorBot_DB`, y guarda evidencia de las ejecuciones y resultados.

## Solución de problemas

| Síntoma | Causa probable | Acción recomendada |
| :--- | :--- | :--- |
| Error de Telegram o Google Sheets al ejecutar | Token incorrecto, OAuth2 vencido o credencial no asignada a todos los nodos. | Renueva o vuelve a autorizar la credencial en n8n, revisa el acceso a la hoja y prueba cada nodo afectado. No pegues secretos en el repositorio. |
| El bot rechaza la fecha | El Wizard requiere una fecha real con formato exacto `AAAA-MM-DD`; por ejemplo, `2026-11-30`. | Verifica ceros iniciales, guiones y que el día exista en el calendario. |
| Conversación parece quedar en un paso anterior | La última fila de `SESSIONS` para el `telegram_user` puede contener un paso o JSON parcial antiguo. | Revisa la fila más reciente y su `datos_parciales`. La sesión activa expira tras 15 minutos de inactividad al llegar un nuevo mensaje. Para reiniciarla, envía `/start`; si persiste, corrige de forma controlada el último estado a `ELEGIR_MATERIA` y `datos_parciales` a `{}`. |
| Reserva creada pero el cupo no cambia a `Ocupado` | Encabezado de Sheets no coincide con la columna `estado ` configurada en `Actualizar_DISPONIBILIDAD`. | Verifica el espacio final en el mapeo del nodo y el encabezado real. Ajusta el nombre del campo para que coincidan exactamente y vuelve a probar en una copia. |
| El tutor no recibe aviso | El workflow exportado no tiene notificación al tutor; solo responde al chat del estudiante. | Es una función pendiente: configura un destino de tutor y un nodo explícito de notificación antes de anunciarla como disponible. |

## Equipo, autores y aportes

Esta distribución describe los entregables visibles en el repositorio y no atribuye a una persona trabajo que no esté respaldado por esos artefactos.

| Integrante | Módulos, flujos y entregables |
| :--- | :--- |
| **Nelly Yulied Benítez Martínez** (`@Yuly18b`) | Flujo principal exportado en `TutorBot.json`: integración Telegram, lógica conversacional del `Cerebro_Wizard`, lectura/escritura de Google Sheets para tutorías, disponibilidad y sesiones. También incorporó la documentación original del proyecto y sus evidencias visuales. |
| **Manuel Esteban Gonzalez Abril** | Documentación de instalación/configuración y esta ampliación técnica: especificación de estados y validaciones, diccionario de datos, arquitectura y diseño de escenarios QA. La matriz QA es una guía de pruebas derivada del JSON; no afirma que las pruebas end-to-end hayan sido ejecutadas. |




