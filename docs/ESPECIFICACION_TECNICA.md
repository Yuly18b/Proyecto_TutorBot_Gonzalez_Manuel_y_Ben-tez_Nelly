# Especificación técnica de TutorBot

Este documento describe el comportamiento que se observa en `TutorBot.json`, el workflow `TutorBot` exportado desde n8n. La hoja enlazada desde el flujo es `TutorBot_DB`. Los nombres de pestaña usados por los nodos son `TUTORES`, `DISPONIBILIDAD`, `TUTORIAS` y `SESSIONS`.

## 1. Componentes del workflow

1. `Telegram Trigger` recibe actualizaciones de tipo `message`.
2. Los nodos `Leer_TUTORES`, `Leer_DISPONIBILIDAD`, `Leer_SESSIONS` y `Leer_TUTORIAS` leen sus pestañas y `Merge` reúne los resultados.
3. `Cerebro_Wizard` identifica al usuario de Telegram, lee su última fila de sesión y procesa el mensaje y los datos de las hojas.
4. `Send a text message` responde al `chatId` del mensaje entrante.
5. `Guardar_SESSION` agrega una fila con el estado conversacional. Al confirmar una tutoría, `Guardar_TUTORIA` agrega la reserva y `Actualizar_DISPONIBILIDAD` marca el cupo como ocupado. Al cancelar, `Actualizar_TUTORIAS` marca la reserva como cancelada y `Actualizar_DISPONIBILIDAD` libera el cupo.

El JSON no contiene un nodo que envíe notificaciones al tutor ni un mecanismo transaccional de bloqueo de cupos.

## 2. Máquina de estados del Wizard

`pantalla_actual` se guarda como `SOLICITAR_TUTORIA`. El detalle del paso conversacional se almacena en `paso_actual`; los datos de trabajo se serializan como JSON en `datos_parciales`.

| Estado (`paso_actual`) | Entrada y validación | Siguiente estado y efecto |
| :--- | :--- | :--- |
| `ELEGIR_MATERIA` | `/start`, `hola`, `menú` o equivalente presenta el menú. Se aceptan las materias configuradas: Programación, Bases de Datos, Matemáticas y Lógica. | Una materia reconocida pasa a `PEDIR_FECHA`. La opción de cancelar pasa a `CANCELAR_TUTORIA`; salir pasa a `CERRADA`. Una entrada no reconocida permanece en el menú. |
| `PEDIR_FECHA` | Acepta una fecha real con formato exacto `AAAA-MM-DD`. También acepta el número de una fecha sugerida que permanezca en `datos_parciales.fechas_sugeridas`. | Con cupos encontrados, guarda las opciones y pasa a `CONFIRMAR_OPCION`. Sin cupo, conserva `PEDIR_FECHA` y muestra hasta tres fechas cercanas dentro de un rango de 21 días, si las encuentra. Una fecha inválida mantiene este estado. |
| `CONFIRMAR_OPCION` | Espera un número dentro del rango de opciones guardadas en la sesión. | Una selección válida crea una tutoría `Asignada`, marca su fila de disponibilidad `Ocupado` y vuelve a `ELEGIR_MATERIA`. Una selección inválida mantiene `CONFIRMAR_OPCION`. |
| `CANCELAR_TUTORIA` | Espera el código de una tutoría, por ejemplo `TUT-08368`. | Si encuentra el código, marca la tutoría `Cancelada`, intenta liberar la disponibilidad y vuelve a `ELEGIR_MATERIA`. Si no lo encuentra, informa el error y vuelve al menú. |
| `CERRADA` | Se alcanza al escribir `salir` o cuando una sesión activa supera 15 minutos sin actividad. | Se registra la sesión cerrada y el bot envía el mensaje de cierre. Un saludo o `/start` inicia el menú de nuevo. |

El workflow agrega filas a `SESSIONS` y, al procesar un mensaje, toma la última fila encontrada para el `telegram_user`. `datos_parciales` contiene los datos de la materia, fecha, opciones, sugerencias y marca de actividad necesarios para continuar el Wizard.

## 3. Reglas de disponibilidad observadas

Para construir las opciones de una fecha, `Cerebro_Wizard`:

1. Convierte la fecha a día de la semana y busca filas de `DISPONIBILIDAD` de ese día.
2. Busca tutores asociados con la materia solicitada; el código considera elegible un tutor cuyo estado esté vacío o sea `Activo`.
3. Excluye filas cuyo estado normalizado contenga `ocupado`, `reservado` o `asignado`; un estado vacío o `Libre` se considera disponible.
4. Presenta las opciones y, al confirmar una, cambia su estado a `Ocupado`.
5. Si no hay opciones, busca hasta tres fechas cercanas (hasta 21 días alrededor de la fecha elegida) que tengan cupos.

### Límites que deben tenerse en cuenta

- La comprobación compara día de semana y estado de la fila; no calcula solapamientos entre intervalos horarios.
- Las opciones se guardan en la sesión y no se vuelven a consultar al recibir la confirmación. Dos ejecuciones simultáneas podrían leer el mismo cupo libre antes de actualizarlo; Google Sheets no ofrece aquí un bloqueo transaccional.
- La reserva se escribe con estado `Asignada`; la cancelación escribe `Cancelada`. El JSON no escribe los estados `Solicitada`, `Confirmada` ni `Finalizada`.
- El nodo de Telegram envía respuesta al chat del estudiante que inició el mensaje. No hay un destino ni una credencial para notificar al tutor en este workflow.
- La búsqueda de cancelación encuentra una tutoría por código, pero el código no comprueba que la reserva pertenezca al `telegram_user` solicitante. Antes de usar el flujo con usuarios reales, se debe agregar esa autorización.
- El JSON configura la columna de actualización de disponibilidad como `estado ` (con espacio final). Verificar que el encabezado real de la hoja coincida exactamente o corregir el mapeo del nodo antes de depender de la actualización.

## 4. Contrato de datos

Los nodos de Google Sheets no declaran validaciones de esquema estrictas; los tipos y convenciones siguientes describen los valores esperados por el código, no restricciones impuestas por Sheets.

| Pestaña | Columna | Tipo / formato esperado | Regla y uso |
| :--- | :--- | :--- | :--- |
| `TUTORES` | `id_tutor` | Texto | Identificador asociado a las filas de disponibilidad y tutorías. |
| `TUTORES` | `nombre` | Texto | Nombre que aparece en las opciones ofrecidas. |
| `TUTORES` | `especialidad_materias` | Texto | Materia o materias usadas para emparejar el tutor con la solicitud. |
| `TUTORES` | `estado` | Texto: `Activo` / `Inactivo` | Solo el estado `Activo` pasa el filtro de tutores. |
| `DISPONIBILIDAD` | `id_dispo` | Texto | Identifica la fila que se marca como ocupada o libre. |
| `DISPONIBILIDAD` | `id_tutor` | Texto | Relaciona el cupo con `TUTORES.id_tutor`. |
| `DISPONIBILIDAD` | `dia_semana` | Texto | Día en español; se compara con el día de la fecha solicitada. |
| `DISPONIBILIDAD` | `hora_inicio` | Texto, preferible `HH:mm` | Inicio del horario que se muestra y se guarda en la tutoría. |
| `DISPONIBILIDAD` | `hora_fin` | Texto, preferible `HH:mm` | Fin mostrado al estudiante; no se usa para comprobar solapamientos. |
| `DISPONIBILIDAD` | `estado` | Texto: `Libre` / `Ocupado` | `Libre` puede ofrecerse; `Ocupado` se excluye. Revisar el espacio final del mapeo de actualización mencionado arriba. |
| `TUTORIAS` | `id_tutoria` | Texto, `TUT-` + sufijo numérico | Código generado al confirmar; el sufijo usa cinco dígitos de `Date.now()` y no garantiza unicidad. |
| `TUTORIAS` | `id_estudiante` | Texto (ID de Telegram) | Identifica al estudiante de la reserva. |
| `TUTORIAS` | `id_tutor` | Texto | Tutor seleccionado. |
| `TUTORIAS` | `materia` | Texto | Materia seleccionada en el Wizard. |
| `TUTORIAS` | `fecha` | Texto `AAAA-MM-DD` | Fecha validada por el Wizard. |
| `TUTORIAS` | `hora` | Texto, preferible `HH:mm` | Hora de inicio; el append actual mapea este campo y no `hora_inicio` / `hora_fin`. |
| `TUTORIAS` | `estado` | Texto: `Asignada` / `Cancelada` | Son los estados escritos por el JSON. No se implementan transiciones a `Solicitada`, `Confirmada` o `Finalizada`. |
| `SESSIONS` | `telegram_user` | Texto (ID de Telegram) | Clave usada por el código para localizar las sesiones del usuario. |
| `SESSIONS` | `pantalla_actual` | Texto; actualmente `SOLICITAR_TUTORIA` | Pantalla lógica del Wizard. |
| `SESSIONS` | `paso_actual` | Texto | Uno de los estados descritos en la máquina de estados. |
| `SESSIONS` | `datos_parciales` | Texto con JSON | Conserva materia, fecha, opciones, sugerencias y actividad entre mensajes. |

## 5. Comprobaciones recomendadas antes de producción

1. Probar confirmaciones simultáneas del mismo cupo y agregar una revalidación inmediatamente antes de guardar la reserva.
2. Comprobar que la actualización de `DISPONIBILIDAD` afecta exactamente una fila y que el encabezado no tiene espacios inadvertidos.
3. Validar que la tutoría a cancelar pertenece al usuario de Telegram que presenta el código.
4. Definir explícitamente el comportamiento de consulta de estado: el workflow actual no implementa una consulta de solo lectura por código.
5. Añadir una notificación al tutor solo después de definir su identificador de Telegram y el proceso de consentimiento/gestión correspondiente.
