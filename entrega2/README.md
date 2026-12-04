# Stage 2: Experiencia sonora

Festival Blaster convierte las melodías de cuatro celebraciones en un juego de memoria musical. Escucha, reconoce y responde antes de que el objeto te alcance.

## Accesos

- [Portada del proyecto](./index.html).
- [Experiencia original](./experiencia.html).
- [Ficha técnica e instrucciones](./ficha-tecnica.html).

## Objetivo

Explorar la memoria y la asociación sonora mediante melodías vinculadas a cuatro celebraciones. El jugador relaciona lo que escucha con una de las opciones visuales.

## Ejecución

Abrir la portada en GitHub Pages y pulsar **ABRIR JUEGO**. Para una revisión local, iniciar `python -m http.server 8768` desde la raíz del repositorio y abrir `http://localhost:8768/entrega2/`.

## Uso

1. Prepara el sonido. Abre el juego, ajusta el volumen y pulsa «Comenzar» para iniciar la partida.
2. Reconoce la melodía. Elige con el mouse o toca el botón de 18 de Septiembre, Navidad, Halloween o Año Nuevo antes de que el objeto alcance al personaje.
3. Consigue diez aciertos. Una respuesta incorrecta o quedarte sin tiempo termina la partida. Puedes usar «Pausa» y después «Continuar».

## Tecnologías y proceso

HTML, CSS y JavaScript. Canvas 2D dibuja al personaje, los objetos y los fuegos artificiales. Los elementos Audio reproducen los archivos WAV de cada celebración y canvas-confetti aporta los efectos de acierto.

Las melodías WAV están en `audio/` y la imagen original permanece en la raíz de esta entrega. La portada sirve de entrada y la ficha documenta el uso; el código de la experiencia conserva sus controles y recursos. El acceso «Volver a la portada» permite regresar desde la experiencia.
