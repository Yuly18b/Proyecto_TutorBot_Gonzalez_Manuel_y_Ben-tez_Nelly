# TutorBot — Sistema de Asesorías Académicas

Sistema automatizado para la gestión y agendamiento de tutorías académicas mediante **Telegram**, **n8n** y **Google Sheets** (`TutorBot_DB`), acompañado de su exportación de flujo (`TutorBot.json`).

## Arquitectura y módulos

* **Interfaz conversacional (Telegram):** Guía al estudiante paso a paso para consultar materias, elegir fecha (con sugerencia de fechas cercanas si no hay cupo exacto), confirmar reservas y cancelar tutorías mediante su código.
* **Orquestación y lógica (n8n — `Cerebro_Wizard`):** Gestiona el estado de la conversación, valida disponibilidad de tutores activos, asigna o libera cupos y actualiza las hojas de cálculo.
* **Base de datos (`TutorBot_DB` en Google Sheets):**
  * `TUTORES`: `id_tutor`, `nombre`, `especialidad_materias`, `estado` (`Activo`/`Inactivo`).
  * `DISPONIBILIDAD`: `id_dispo`, `id_tutor`, `dia_semana`, `hora_inicio`, `hora_fin`, `estado` (`Libre`/`Ocupado`).
  * `TUTORIAS`: `id_tutoria`, `id_estudiante`, `id_tutor`, `materia`, `fecha`, `hora`, `estado`.
  * `SESSIONS`: `telegram_user`, `pantalla_actual`, `paso_actual`, `datos_parciales`.

## Acceso a la base de datos (`TutorBot_DB`)

* **Enlace de la hoja de cálculo:** `[https://docs.google.com/spreadsheets/d/1qnV6B48Hc5-C8FhiSTTlaoi6_Ks5_G78KGjIIIu_wug/edit?usp=sharing]`
* **Nivel de acceso configurado:** `Lector` (o `Editor` si se requiere colaboración/edición directa) por enlace o con acceso habilitado para revisión.
* **Verificación:** Confirmar que las pestañas `TUTORES`, `DISPONIBILIDAD`, `TUTORIAS` y `SESSIONS` carguen sin solicitar permisos adicionales.

## Archivos del proyecto

* `TutorBot.json`: Flujo completo exportado desde `n8n`.
* `README.md`: Documentación general del sistema.

## Instrucciones rápidas

1. Importar `TutorBot.json` en una instancia de `n8n`.
2. Configurar las credenciales de **Telegram Bot API** y **Google Sheets** apuntando a `TutorBot_DB`.
3. Publicar/activar el flujo y probar la interacción desde el bot en Telegram.

## Capturas del flujo y evidencias

> *Pendiente de complementar con capturas del flujo en `n8n`, hojas de `TutorBot_DB` y pruebas en Telegram.*
