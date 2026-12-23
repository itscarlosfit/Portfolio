# Carlos Negrete · Portfolio

## Vista local

Desde la carpeta del proyecto, ejecuta `python -m http.server 3000` y abre
[localhost:3000](http://localhost:3000/). El sitio carga módulos, archivos JSON
y modelos locales mediante HTTP. También admite GitHub Pages en una subcarpeta.
Para usar la cámara hace falta HTTPS o localhost y permiso del navegador.

## Contenido

- `index.html` contiene la portada, la trayectoria y las demos. El idioma
  inicial es inglés. El selector EN/ES guarda la preferencia en el navegador.
- `language.js` traduce los textos de la interfaz. Actualiza las claves si
  editas el texto en inglés. Los casos de estudio y las descripciones de
  capturas en ambos idiomas están en `projects.json`.
- `playground.js` y `scroll.js` dibujan las escenas con Three.js y Canvas.
  La preferencia de movimiento reducido desactiva el movimiento automático.
- `assets/projects/banafit/` contiene las capturas de la beta de iOS.
- `Carlos-Negrete-Resume.pdf` es el CV público en inglés.

## Laboratorio de IA

El clasificador de dígitos usa una red 196 → 80 → 10. El archivo
`tools/train-digits.py` documenta el entrenamiento. El binario publicado
obtuvo 9 753 aciertos sobre 10 000 imágenes de prueba de MNIST. Esta métrica
corresponde al conjunto de prueba y no garantiza la precisión de dibujos nuevos.

El detector de objetos se carga solo al analizar la foto o activar la cámara.
Los fotogramas y dibujos se procesan localmente. El formulario de contacto y
el chat Nami usan servicios externos independientes.

## Dependencias

Los archivos de licencia y las fuentes se encuentran en `assets/vendor`,
`assets/fonts`, `assets/vision` y `assets/icons`. Los iconos de tecnologías
provienen de [Devicon 2.17.0](https://github.com/devicons/devicon/tree/v2.17.0).

## Materias y repositorios

El selector de materias toma sus datos de `courses.json`. La selección se basa
en el [plan 2017 de la UAA](https://www.uaa.mx/portal/wp-content/uploads/2017/08/ing_computacion_inteligente.pdf).
El campo `repo` indica una materia que aparece en el README del proyecto.
El campo `related` enlaza a código sobre el mismo tema sin atribuirlo a esa clase.

La demo del laberinto en `maze.js` adapta [RL-Labyrinth](https://github.com/itscarlosfit/RL-Labyrinth)
a una cuadrícula editable de 8 × 8 en JavaScript. Conserva los valores de
aprendizaje, descuento, exploración y recompensas del original. Limita cada
episodio a 256 pasos y verifica que la meta sea accesible antes de entrenar.
