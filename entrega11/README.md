# Stage 11: Evolución del Miniarcade

Propuesta de mejora para el examen final del Taller de Diseño de Interfaces, diciembre de 2026. Evoluciona el controlador de **Misterios por todas partes** sin cambiar su distribución de cinco botones y un deslizador. Se presenta como un proyecto independiente en Stage 11; [Entrega 5 conserva el Miniarcade original](../entrega5/).

## Concepto y objetivos

El mando incorpora una pantalla auxiliar que confirma el personaje elegido mediante un gesto breve. La bienvenida muestra la camioneta, se reproduce una vez y conserva su última imagen hasta seleccionar un personaje. El juego completo sigue ejecutándose en el computador.

Se busca reforzar la identidad visual del juego, hacer reconocible START, ampliar el agarre del deslizador y facilitar el mantenimiento del interior.

## Diagnóstico y respuesta

| Observación del prototipo | Mejora propuesta |
| --- | --- |
| Hueco frontal sin pantalla funcional | TFT de 2,4 pulgadas con bienvenida y personajes |
| Pulsador rojo pequeño | Botón arcade rojo del mismo tipo que los otros cuatro, con rótulo START |
| Cursor de deslizador pequeño | Mango corto con acople propio, conservando el movimiento lineal |
| Decoración arcade genérica | Marco frontal con fantasma y lupa, laterales ilustrados y marquesina |
| Montaje mejorable para acceder al cableado | Tapas desmontables con tornillos e insertos; panel de controles con encajes en los bordes |

Son observaciones de diseño sobre el prototipo. La mejora de comodidad aún debe contrastarse con usuarios; no se presentan como resultados medidos.

## Qué está preparado

- Página de propuesta, comparación y plan.
- Modelo GLB reconstruido en Blender: 23.996 triángulos, unos 5,1 MB, dos mallas y cuatro imágenes integradas. Las pegatinas son texturas planas. La lupa corregida queda fuera del hueco del TFT.
- Visor 360° con rotación, zoom y vistas predefinidas.
- Pantalla simulada de 320 × 240 sobre el propio modelo y en una ampliación sincronizada.
- Bienvenida de 12 fotogramas y cinco personajes de 8 fotogramas cada uno: 52 en total, sin bucles.
- Imágenes del diseño, fijaciones, mango y pegatinas.

## Qué queda para implementar físicamente

Compra y verificación del módulo exacto; CAD de fabricación y holguras; impresión y montaje; adaptación de voltajes; firmware de pantalla y tarjeta; comunicación del personaje desde el juego y pruebas de uso y latencia. La fluidez mostrada en el navegador no es una medición del Arduino.

El GLB es un modelo visual, no un archivo CAD de producción. El alojamiento USB se debe alinear con el conector real del Uno ya fijado a su soporte. Se reservan los volúmenes de botones y cables bajo el panel; no se añade una bandeja inferior.

## Tecnologías y librerías de esta demostración

HTML, CSS, JavaScript, Canvas 2D y **model-viewer 4.1.0** de Google, incluido localmente en `vendor/` junto a su licencia Apache 2.0. Las fuentes son Press Start 2P y Plus Jakarta Sans desde Google Fonts, con alternativas locales del sistema si no cargan. El modelo tiene una copia web con coordenadas UV en el TFT para aplicar la animación como textura; se conserva su geometría.

No hay instalación de paquetes, cuentas ni servicios de servidor. El sitio se publica en GitHub Pages.

## Ejecución local

Desde la raíz del repositorio:

```sh
python -m http.server 8768
```

Abrir `http://localhost:8768/entrega11/`. No abrir el HTML mediante `file://`, ya que el navegador puede bloquear los archivos GLB y JSON.

Arrastrar el modelo para girar, usar sus botones de vista o la rueda para acercar. Seleccionar Inicio o un personaje reproduce la secuencia una vez y mantiene su última pose. Una nueva selección interrumpe la anterior. Se respeta la preferencia de movimiento reducido mostrando directamente la pose final. Hay imágenes estáticas de referencia si el navegador no puede mostrar WebGL.

## Pantalla y memoria

Módulo de referencia: TFT **SPI ILI9341 de 2,4 pulgadas**, LCDWIKI MSP2401/MSP2402, 320 × 240 píxeles, área activa 48,96 × 36,72 mm, placa 77,18 × 42,72 mm. El táctil no se utiliza. Estas medidas son de ese módulo; se confirma el modelo del vendedor antes de cerrar el CAD.

El Uno R3 dispone de 32 KB de flash y 2 KB de SRAM. Un cuadro RGB565 de 320 × 240 ocupa 153.600 bytes, por lo que no cabe en su RAM. Se propone almacenar fotogramas en tarjeta y dibujar bloques pequeños:

- Retratos: 64 × 64 × 2 = 8.192 bytes por pose; ampliación visual 3×.
- Bienvenida: 96 × 64 × 2 = 12.288 bytes por pose; ampliación visual 3×.
- 40 poses de personajes y 12 de bienvenida: 475.136 bytes de píxeles sin cabeceras.

El código Arduino actual solo envía controles a 115200 baudios. La implementación futura añadirá recepción de un identificador de personaje y un estado de animación basado en tiempo, sin `delay()` que bloquee controles. El navegador enviará identificadores al cambiar de selección, no imágenes completas por el puerto serial.

### Pines propuestos

| Función | Uno R3 |
| --- | --- |
| Controles actuales | D2–D6 y A0, se conservan |
| SPI de TFT y tarjeta | D11 MOSI, D13 SCK |
| Lectura de tarjeta | D12 MISO |
| TFT CS | D10 |
| SD CS | D9 |
| TFT DC y RESET | D7 y D8 |
| Serial USB | D0 y D1 reservados |

El módulo de referencia admite alimentación de 3,3–5 V, pero sus señales son de 3,3 V. Las seis salidas del Uno hacia TFT y tarjeta requieren adaptación lógica compatible con SPI si el módulo no la incorpora. Se verifica alimentación de la tarjeta y retroiluminación, se comparte GND y no se alimenta toda la pantalla desde el pin de 3,3 V del Uno, limitado a 50 mA.

No se usa un shield paralelo que ocupe los pines de los controles. Las conexiones propuestas se comprobarán con la placa que se compre y no sustituyen su ficha técnica.

## Recursos

Reutilizar Uno R3, cuatro botones morados, deslizador, USB y cables. Incorporar un TFT SPI con lector de tarjeta, tarjeta compatible, adaptación lógica necesaria, un botón rojo grande, acople y mango ligeros, soporte de pantalla, insertos y tornillos M3, piezas de carcasa y vinilos. El presupuesto se cotiza con modelos y proveedores concretos.

## Plan de trabajo: 30 horas, tres semanas

| Etapa | Entregable | Dedicación |
| --- | --- | --- |
| Semana 1: medición y selección | Ficha de componentes, cotización y plantilla a escala | 3 h |
| Semana 1: CAD | Marco, soporte, tapas, alojamientos y acople | 6 h |
| Semana 2: electrónica | TFT y tarjeta funcionando con el Uno y adaptación lógica | 5 h |
| Semana 2: software | Exportación RGB565, comunicación y secuencias sin bloqueo | 7 h |
| Semana 3: construcción | Montaje, botón rojo y pegatinas ajustadas | 5 h |
| Semana 3: evaluación | Registro con tres usuarios, correcciones y video final | 4 h |

Estimación después de recibir componentes; compra e impresión dependen de disponibilidad. Entregables de aceptación: pantalla legible, secuencia inicial que se detiene, personaje que cambia e interrumpe otra secuencia, controles que siguen respondiendo, recorrido completo del deslizador y acceso al USB y al cableado. Si la animación retrasa los controles, se reduce primero el área actualizada y la frecuencia antes de evaluar otra placa.

## Estructura

`index.html`: presentación; `style.css`: estética y adaptación a celular; `propuesta.js`: animaciones y textura del TFT; `assets/modelos/`: modelo GLB; `assets/`: imágenes, atlas y manifiesto de animaciones; `vendor/`: visor y licencia.

El juego, el video del prototipo y el sketch actual permanecen en sus carpetas anteriores. Los renders corresponden al modelo editado en Blender; las ilustraciones de montaje y las pegatinas son propuestas visuales generadas. No se atribuyen pruebas físicas aún no realizadas.

## Fuentes y proceso

- [Documentación del módulo LCDWIKI](https://www.lcdwiki.com/2.4inch_SPI_Module_ILI9341_SKU:MSP2402): resolución, dimensiones y niveles de señal.
- [Ficha oficial del Arduino Uno R3](https://store.arduino.cc/products/arduino-uno-rev3): memoria y alimentación.
- [API de model-viewer](https://modelviewer.dev/docs/): textura de Canvas para la pantalla simulada.
- [Construcción del prototipo](../entrega5/index.html#construction): fotografías de materiales, soldadura e impresión.
- [Video funcional del prototipo](https://youtu.be/XxRsVFVHQQ8).

Datos revisados el 3 de diciembre de 2026. El examen contempla una propuesta de evolución; la fabricación e integración física se plantean en el plan.
