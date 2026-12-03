# Stage 1: Electrodoméstico

Un catálogo interactivo que compara tres propuestas de interfaz para un microondas: analógica, digital y táctil.

## Accesos

- [Portada del proyecto](./index.html).
- [Experiencia original](./experiencia.html).
- [Ficha técnica e instrucciones](./ficha-tecnica.html).

## Objetivo

Observar cómo cambia la interacción con un mismo electrodoméstico al pasar de perillas y botones a controles digitales y táctiles. Las entradas y salidas se presentan como parte de un análisis de interfaz.

## Ejecución

Abrir la portada en GitHub Pages y pulsar **ABRIR CATÁLOGO**. Para una revisión local, iniciar `python -m http.server 8768` desde la raíz del repositorio y abrir `http://localhost:8768/entrega1/`.

## Uso

1. Elige una propuesta. Entra al catálogo y pulsa «Ver especificaciones y UI» bajo uno de los tres modelos.
2. Revisa la interfaz. Observa el despiece y compara los controles de entrada con las respuestas de salida del sistema.
3. Compara los modelos. Usa «Volver al catálogo» para pasar de la versión analógica a la digital o la táctil.

## Tecnologías y proceso

La aplicación está construida con HTML, CSS, JavaScript y p5.js. Un lienzo dibuja las tarjetas y la ficha del modelo elegido. Los botones permiten abrir cada ficha y regresar al catálogo.

Las imágenes y los archivos originales permanecen en esta carpeta. La portada sirve de entrada y la ficha documenta el uso; el código de la experiencia conserva sus controles y recursos. El acceso «Volver a la portada» permite regresar desde la experiencia.
