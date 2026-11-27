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




