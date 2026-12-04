# UAI
# Portafolio Taller de Interfaces - 2026

Repositorio dedicado a los proyectos y entregas del curso Taller de Interfaces.

## Estructura del Proyecto

* **Entrega 1:** Lámina de Análisis de Interfaces de Electrodoméstico.
* **Entrega 2:** Experiencia Sonora e Interactiva Web.
* **Entrega 3:** Sintetizador y Control Sonoro en Max/MSP.
* **Entrega 4:** Plataforma de Sonificación de Datos (TwoTone) y Sonificación de Imágenes.
* **Entrega 5:** [Miniarcade](./entrega5/), controlador físico con Arduino Uno R3 y carcasa impresa en 3D para jugar *Misterios por todas partes*. Incluye el esquema de conexiones y una demo jugable.
* **Entrega 6:** [Faro Morse](./entrega6/), proyecto grupal que transforma alertas de voz en señales luminosas con Arduino y una tira de ocho LEDs. Incluye el controlador web, el código Arduino, fotografías del proceso, video explicativo y lámina del proyecto.

* **Stage 7:** [Interacción con MediaPipe](./entrega7/), tres experiencias de cámara que responden a gestos de rostro, mano y cuerpo.
* **Stage 8:** [3D Interaction](./entrega8/), realidad aumentada con un marcador y un modelo 3D animado.
* **Stage 9:** [CRONOS](./entrega9/), viaje inmersivo por cuatro ecosistemas prehistóricos desde una estación temporal. Incluye exploración en 360°, fichas de campo y sonido ambiental.
* **Stage 10:** [Fosa de Atacama](./entrega10/), expedición científica interactiva inspirada en JCATE 2026. Incluye la guía de uso, la ficha técnica y la demo estable 7.1.
* **Stage 11:** [Evolución del Miniarcade](./entrega11/), propuesta de mejora del controlador de Entrega 5. Incluye diagnóstico, rediseño físico, modelo 360°, simulación de pantalla y plan de trabajo.

## Audios, videos y modelos 3D

Cada entrega conserva sus recursos dentro de su propia carpeta. Al mover un recurso se actualizan también sus enlaces en la experiencia y su documentación.

| Entrega | Audios | Videos | Modelos 3D |
| --- | --- | --- | --- |
| 2 · Experiencia sonora | [`entrega2/audio/`](./entrega2/audio/) | — | — |
| 4 · Sonificación | [`entrega4/audio/`](./entrega4/audio/) | — | — |
| 5 · Miniarcade | Sonido generado en el juego | [Presentación en YouTube](https://youtu.be/XxRsVFVHQQ8) | — |
| 6 · Faro Morse | — | [`entrega6/video/`](./entrega6/video/) | — |
| 7 · MediaPipe | — | [`entrega7/video/`](./entrega7/video/) | — |
| 8 · Interacción 3D | — | [`entrega8/video/`](./entrega8/video/) | La experiencia enlazada gestiona sus propios recursos |
| 9 · CRONOS | Ambiente generado en la experiencia | [`entrega9/video/`](./entrega9/video/) | [`entrega9/demo/assets/models/`](./entrega9/demo/assets/models/) |
| 10 · Fosa de Atacama | [`entrega10/demo/narracion/`](./entrega10/demo/narracion/) | [`entrega10/video/`](./entrega10/video/) | [`entrega10/demo/modelos/`](./entrega10/demo/modelos/) |
| 11 · Evolución del Miniarcade | — | Animaciones generadas desde los atlas de imágenes | [`entrega11/assets/modelos/`](./entrega11/assets/modelos/) |

Los modelos de CRONOS terminados en `.glb.js` contienen los datos 3D que carga la demo; se conservan junto a sus créditos. En Fosa de Atacama, `modelos/biologia/` contiene los organismos animados y `modelos/entorno/` el fondo marino. Las versiones antiguas de los modelos que ya no usa la demo se retiraron del árbol actual y siguen disponibles en el historial de Git.
