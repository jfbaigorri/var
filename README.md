# VAR Terreno

Aplicación web de prueba para registrar en terreno evaluaciones de sistemas de supresión de incendios. Permite completar el formulario VAR desde un celular, adjuntar evidencias, consultar la puntuación y descargar el informe.

> **Página de prueba · No oficial.** VAR Terreno se ofrece para demostración y revisión. No es una herramienta oficial de Johnson Controls ni de ANSUL. Los resultados son preliminares y deben verificarse con los procedimientos oficiales.
>
> **Test site · Unofficial.** VAR Terreno is provided for demonstration and review. It is not an official Johnson Controls or ANSUL tool. Results are preliminary and should be verified against official procedures.

## Publicar en GitHub Pages

1. Sube el contenido descomprimido del paquete a la raíz de la rama `main`. Deja `index.html`, `sw.js` y `.nojekyll` en la raíz, junto a los demás archivos.
2. En GitHub, abre **Settings → Pages**. En **Source**, selecciona **Deploy from a branch**, elige `main` y `/(root)`, y guarda.
3. Cuando termine el despliegue, abre el enlace que aparece en **Settings → Pages**.

Si la página es para revisiones internas, verifica quién puede acceder a GitHub Pages antes de publicar. La visibilidad del repositorio y la del sitio se administran por separado.

## Usar la aplicación

1. **Prepara el celular.** Abre el sitio con internet y espera a que aparezca **Disponible sin conexión**. Selecciona **Español** o **English** en la barra superior.
2. **Crea una evaluación.** Pulsa **Nueva evaluación** y completa **Datos de la evaluación**. Indica el tipo de panel y las cantidades de los componentes instalados, ya que se usan para calcular la puntuación.
3. **Completa la revisión.** Selecciona la sección y el componente correspondiente. En **Nota y fotos**, agrega observaciones, toma fotos o adjunta archivos. Los cambios se guardan en el navegador.
4. **Registra una nota de voz.** Pulsa **Grabar nota de voz** o **Adjuntar audio**. Selecciona el idioma del audio y pulsa **Transcribir audio**. Antes de salir a terreno, usa **Preparar idioma sin conexión** con internet para cada idioma que vayas a dictar. La descarga inicial es de aproximadamente 45 MB por idioma. Revisa y corrige la transcripción antes de entregar el informe.
5. **Revisa el resultado.** La **Puntuación VAR** aparece en la lista de evaluaciones y al abrir una. En **Hallazgos y cierre** puedes consultar el desglose por sección.
6. **Exporta o respalda.** Abre **Exportar evaluación** y elige el formato que necesitas.

| Opción | Contenido |
| --- | --- |
| **Descargar PDF del VAR** | Hoja de evaluación en el formato original en español, tarjeta de puntuación y anexo de fotos y notas. |
| **Informe HTML con fotos** | Informe para abrir en un navegador, con la interfaz del informe en el idioma seleccionado. |
| **Descargar Excel del VAR** | Plantilla de evaluación en español, en formato XLSX sin macros, con los campos completados y una pestaña de notas y evidencias. Incluye vista previa para fotos JPEG y PNG. |
| **Excel con archivos de evidencia (ZIP)** | Incluye el XLSX y los archivos originales de fotos y audio, cuando hay evidencias adjuntas. |
| **CSV para Excel** | Respuestas, notas y referencias de celda para traspasar los datos a la plantilla. |
| **Respaldo completo** | Archivo JSON con la evaluación y sus evidencias. Usa **Importar respaldo** para abrir una copia en otro dispositivo o dirección. |

Las evaluaciones quedan guardadas en el navegador y la dirección donde se crearon. Si cambias de dispositivo, navegador o URL, exporta un respaldo desde la ubicación anterior e impórtalo en la nueva. Borrar los datos del sitio puede eliminar las evaluaciones locales.

## Probar y modificar en local

Desde la carpeta que contiene `index.html`, inicia un servidor HTTP local:

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Abre [http://127.0.0.1:8080/](http://127.0.0.1:8080/). Para comprobar el modo sin conexión, espera a que se prepare la app, detén el servidor y vuelve a cargar la página.

| Archivo | Qué controla |
| --- | --- |
| `index.html`, `style.css` | Encabezado, aviso de prueba, estilos e interfaz adaptable. |
| `app.js`, `schema.js`, `i18n.js` | Navegación, guardado local, campos y traducciones. |
| `score.js` | Reglas de la puntuación VAR. |
| `pdf-export.js`, `var-pdf-template.pdf`, `var-pdf-cells.json` | Generación del PDF y posición de las respuestas en la plantilla. |
| `dictation.js`, `vosk-0.0.8.js`, `voice-*.bin` | Grabación, transcripción y modelos de voz locales. |
| `sw.js`, `manifest.webmanifest` | Caché sin conexión e instalación de la app. |

Al publicar cambios en los recursos guardados sin conexión, actualiza el nombre de la caché en `sw.js`. Tras el despliegue, abre el sitio con internet y vuelve a cargarlo para recibir la nueva versión.
