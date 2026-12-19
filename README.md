# CUEVA · Motor de ayudas, mercado y alianzas

Plataforma de inteligencia de **financiación pública, socios y mercado** para CUEVA OS y sus marcas (EDRO, NANCA, MOOLDE, NEMUS, i-Slab, iPath, Vector, Neuronas…). Revisión del **19 de diciembre de 2026**.

> Documento de trabajo interno de EDRO / CUEVA. No acredita elegibilidad ni derecho a ninguna ayuda; las bases y convocatorias oficiales prevalecen. No se ha contactado a las entidades citadas.

## Abrir

- **Windows:** doble clic en `Abrir MOTOR DE AYUDAS CUEVA.cmd` (Chrome o Edge con perfil propio).
- **Cualquier sistema:** abrir `index.html` en un navegador actual (Chrome, Edge, Firefox). No necesita servidor, instalación ni conexión; la página bloquea toda red por CSP.
- **GitHub Pages:** también funciona publicada como sitio estático (rama `main`, carpeta raíz).

**Código de acceso:** se solicita en la portada (seis dígitos, facilitado por EDRO / CUEVA). La portada es una barrera de acceso visual: en una web estática **no es un control de seguridad**, porque quien tenga los archivos puede leer los datos. La confidencialidad depende de que el repositorio sea privado.

Tema claro y oscuro con el botón ☀/☾ de la barra superior (se recuerda en el navegador). El candado vuelve a la portada.

## Salas

| Sala | Qué hace |
|---|---|
| **Radar** | Mejor ayuda y mejor socio por proyecto, palancas transversales, próximos cierres y calendario |
| **Buscador de ayudas** | Texto libre + «para quién» (CUEVA, empresa emergente, pyme balear, fabricante, centro tecnológico, ayuntamiento o uno de los 19 proyectos). Facetas UE / internacional / nacional / regional, comunidad, instrumento, estado, sector y tema. Cribado con motivo, explicación por rasgo, comparador y 👍/👎 para reentrenar |
| **Proyectos** | 19 proyectos anclados en el Atlas 04: matriz proyecto × ámbito, ayudas, socios, capacidades y **dossier PDF** |
| **Partners** | 1.672 entidades con pesos editables, mapa semántico (t-SNE + k-medias) y **constructor de consorcio** por roles |
| **Seguimiento** | Tablero kanban de solicitudes (por estudiar → presentada → concedida), notas, plazos, exportar/importar JSON. Se guarda solo en el navegador |
| **Capacidades** | 218 capacidades de CUEVA OS: matriz capa × dominio, flujo capacidad → proyecto → financiación, brechas P0 |
| **Mercado** | Índice de oportunidad por sector, mapa de atractivo, embudo de expedientes |
| **Territorio 3D** | Provincias extruidas por oportunidad, programas regionales, socios y registros |
| **Red** | Grafo multicapa con PageRank y comunidades |
| **Laboratorio IA** | Corpus, vecinos semánticos, validación cruzada, importancia de rasgos y reentrenamiento en el navegador |
| **Calculadora** | Motor normativo de PERTE L1, L3 e IND 2027 |
| **Método** | Procedencia, huellas SHA-256, límites |

`Ctrl + K` busca en todo. `Esc` cierra.

## Catálogo (investigado el 19/12/2026 en fuentes oficiales)

| Ámbito | Programas | Verificados |
|---|---:|---:|
| UE | 40 | 39 |
| Internacional | 30 | 27 |
| Nacional | 45 | 39 |
| Regional (17 CC. AA., Ceuta y Melilla) | 54 | 44 |
| **Total** | **169** | **149** |

Más 54 entidades del ecosistema de I+D. «Verificado» = una página oficial consultada confirma el programa y sus datos clave; lo no confirmado queda vacío y explicado en «cautelas». Fichas editables en `catalogo/*.json` (esquema en `catalogo/ESQUEMA.md`).

## Motores

- **Ayudas:** ontología bilingüe, BM25 con expansión, incrustaciones entrenadas en local (PPMI + SVD aleatorizada) sobre ~5 M caracteres de normativa y el catálogo, vectores SIF y red neuronal **RankNet** (12 rasgos explicables → 16 neuronas). Validación cruzada por familias de proyecto: nDCG@10 ≈ 0,71, MAP ≈ 0,71, MRR ≈ 0,92 frente a 0,31 / 0,28 / 0,59 de BM25. Las métricas miden coherencia con el criterio editorial de EDRO / CUEVA (624 juicios en `herramientas/etiquetas.mjs`), no probabilidad de concesión.
- **Partners:** encaje semántico, encaje con las 8 capas de CUEVA OS, rol necesario, territorio, evidencia, relación existente y centralidad; consorcio por asignación voraz con mejora local.

## Verificación

`node herramientas/prueba.cjs` (Chrome sin interfaz, `file://`, sin red) comprueba: portada (código incorrecto rechazado, correcto concedido, el código no figura en el documento); recuentos; rankings de referencia; robustez del motor ante entradas extremas; cribado; calculadora; las doce salas en tema oscuro y claro; comparador, seguimiento, dossier, consorcio, buscador global y reentrenamiento; un **recorrido de estrés** que acciona cada botón, selector y casilla de cada sala; vista móvil de 390 px; y cero errores y cero peticiones de red. Resultado en `verificacion/resultado.json`.

## Estructura

```
index.html            entrada
app/                  aplicación compilada (plataforma.js, plataforma.css, datos.js, modelo.js, perte.js, fuentes/)
src/                  código fuente (ES modules) · src/ia: motores
catalogo/             fichas de programas y ecosistema (JSON)
herramientas/         compilación, entrenamiento, etiquetas, proyectos y prueba
```

Recompilar (`npm install && node herramientas/compilar.mjs`) requiere además el espacio de trabajo local de EDRO / CUEVA (corte PERTE, Atlas 04 y normativa), que no se incluye en este repositorio; la aplicación compilada en `app/` es completa.

## Licencias de terceros

three.js (MIT). Tipografías Inter, Archivo y JetBrains Mono (SIL Open Font License 1.1). Cartografía AU del IGN (CC BY 4.0, ign.es) e INE DIRCE (CC BY 4.0), adaptadas. Logotipo y marcas CUEVA / EDRO: propiedad de sus titulares. Los textos de convocatorias pertenecen a sus organismos y se citan con enlace.
