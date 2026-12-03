# Entrega 5: Miniarcade

Controlador físico para **Misterios por todas partes**, un juego de investigación en la Mansión Brumosa. Cinco botones y un deslizador permiten moverse, saltar, interactuar, pausar y ajustar pruebas como la radio. Está pensado para jugar en un computador conectado por USB a un Arduino Uno R3.

## Objetivos

- Relacionar acciones físicas sencillas con distintas mecánicas del juego.
- Construir una carcasa de escritorio impresa en 3D.
- Enseñar los controles mediante un tutorial integrado.
- Proyectar una mejora viable del mando, su identidad visual y su mantenimiento.

## Accesos

- [Presentación y proceso de construcción](./index.html).
- [Demo del juego](./juego/).
- [Video demostrativo del prototipo](https://youtu.be/XxRsVFVHQQ8).
- [Lámina del controlador](./material/lamina-miniarcade.pdf).
- [Código Arduino actual](./material/arduino_mando_arcade.ino).
- [Propuesta de mejora para el examen final](./actualizacion/).
- [Documentación técnica y plan de esa propuesta](./actualizacion/README.md).

## Tecnologías y hardware del prototipo

HTML, CSS y JavaScript en el navegador; Web Serial para la comunicación USB. Arduino Uno R3, cuatro botones arcade, pulsador rojo, potenciómetro deslizante B103 de 10 kΩ, placa perforada y carcasa impresa en 3D. El sketch usa las funciones estándar de Arduino.

## Ejecución

El sitio funciona en GitHub Pages. Para revisarlo localmente, desde la raíz del repositorio:

```sh
python -m http.server 8768
```

Abrir `http://localhost:8768/entrega5/`. No requiere instalar dependencias del sitio.

Para el mando, cargar `material/arduino_mando_arcade.ino` en el Uno R3 mediante Arduino IDE. Botones: D2 izquierda, D3 derecha, D4 arriba, D5 abajo y D6 rojo; señal del deslizador en A0. Los botones usan `INPUT_PULLUP` y GND común. El sketch envía `left,right,up,down,red,sliderPercent` a 115200 baudios. La ficha web muestra el cableado completo.

En Chrome o Edge de escritorio, abrir la demo y seleccionar **Conectar control** para autorizar el puerto USB. También se puede jugar con teclado: flechas para desplazamiento, Arriba o Espacio para saltar, F para interactuar, Enter para confirmar o pausar, Re Pág / Av Pág para el deslizador.

## Proceso y alcance de la mejora

La presentación conserva las fotografías de materiales, soldadura, placa terminada, impresión 3D y modelo montado, además del video funcional.

La actualización se publica en una subcarpeta independiente. Incluye diagnóstico, nueva propuesta física, pegatinas, animaciones de selección y bienvenida, modelo 3D y plan de 30 horas. Es una **simulación digital**: la nueva pantalla todavía no está implementada en el Arduino. El juego y el sketch del prototipo se conservan.
