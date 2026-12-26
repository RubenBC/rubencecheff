# Changelog — RubenceChef (Hotel Kitchen Pro)

Todas las versiones notables de la app, de más reciente a más antigua.

---

## v237 — Radio: más paciencia al conectar
- La app ya no corta una emisora lenta a los 8 segundos (eso la hacía empezar de cero): espera hasta 1 minuto sin recibir nada y, si van llegando datos, no la corta.
- Si la conexión falla, reintenta hasta 4 veces, esperando cada vez un poco más (antes 2 veces seguidas).

## v236 — Radio: conexión
- Si una emisora no responde, la app vuelve a conectar sola (hasta 2 veces) en vez de quedarse en «Conectando…» sin fin. Si tampoco, avisa del error. También reconecta si se corta mientras suena.
- Aviso «Va lenta, sigue conectando…» cuando la emisora tarda más de 5 segundos.
- Al entrar en la pestaña Radio se prepara la conexión con las emisoras (favoritas primero) para que arranquen antes.

## v235 — Cuenta de cocina
- La cuenta de cocina deja de usar un dominio sin registrar. La contraseña es la misma y los dispositivos con la sesión abierta siguen dentro.

## v234 — Seguridad
- **Copia completa:** Admin → Sistema → «Guardar copia completa» descarga un .zip con todos los datos, las fotos de los platos y las melodías, para poder recuperarlo todo. El aviso semanal se apaga con esta copia; el recetario en PDF queda solo para leer o imprimir.
- **Historial de cambios:** Admin → Sistema enseña qué se ha creado, cambiado o borrado en platos, producciones, etiquetas, pesos y salmueras. Se guarda 12 meses y no se puede modificar desde la app.
- **Comentarios:** la app y la base de datos solo aceptan datos válidos, con un límite de comentarios seguidos.
- **Cerrar sesión en este dispositivo** ya no cierra la sesión en los demás.
- Las librerías externas van dentro de la app y el navegador bloquea scripts de otras webs. Generador de PDF actualizado (jsPDF 4.2.1).
- Permisos de la base de datos reducidos al mínimo y lista de fotos cerrada al público.
- La app no se puede mostrar dentro de otra web.

## v233 — Alérgenos: solo imprimir
- **Utilidades → Alérgenos:** quitada la opción de compartir el PDF. Quedan dos botones: «Imprimir tabla» y «Imprimir por plato».
- La tabla impresa es más compacta (filas más bajas y columna del plato más ancha).

## v232 — Alérgenos por plato
- **Utilidades → Alérgenos:** nuevo botón «Por plato». Crea un PDF con cada plato y, debajo, sus producciones y lo de «Y lleva», cada línea con sus alérgenos (y Cerdo si lo lleva).
- Está siempre disponible, sea cual sea el ajuste de la carta mejorada o sencilla. Sin «se puede quitar» ni embarazo.

## v231
- **Imprimir la carta de alérgenos mejorada:** los textos largos de la columna Embarazo («Sin bacon ni huevo») ya no salen cortados.

## v230 — Carta de alérgenos: mejorada o sencilla
- **Admin → Sistema → Carta de alérgenos (PDF):** botón para elegir la versión que se crea, comparte o imprime. Vale para todos los dispositivos. Por defecto, desactivado (sencilla).
- **Mejorada:** aros naranja (se puede quitar), leyenda, avisos y columna Embarazo, como en la v226.
- **Sencilla:** solo puntos azules y columna Cerdo, como en la v227.
- Las fichas de los platos no cambian con este botón.

## v229 — Vuelven «se puede quitar» y embarazo
- Se deshacen la v227 y la v228: todo queda como en la v226.
- **Ficha del plato y Utilidades → Alérgenos:** vuelve «(se puede quitar)», también en el aviso Cerdo, y la tarjeta Embarazo.
- **Carta de alérgenos (PDF e imprimir):** vuelven los aros naranja, la leyenda, los avisos y la columna Embarazo.
- Vuelven los riesgos en embarazo del editor de producciones, la etiqueta automática «No apto embarazo» y la búsqueda «embarazo».

## v228 — Fuera «se puede quitar» y embarazo
- **«Se puede quitar»** eliminado de toda la app: ya no sale al tocar un alérgeno ni en el aviso Cerdo.
- **Embarazo** eliminado de toda la app: tarjeta de la ficha del plato y de la producción, riesgos en el editor de producciones, etiqueta automática «No apto embarazo» y búsqueda «embarazo».
- Los alérgenos y el aviso Cerdo siguen igual. Las columnas antiguas se conservan en la base de datos, sin uso.

## v227 — Carta de alérgenos solo con puntos azules
- **Carta de alérgenos (PDF e imprimir):** todo lo que lleva el plato sale con punto azul, aunque se pueda quitar. Desaparecen los aros naranja, la leyenda de colores y los avisos de «se puede quitar».
- Quitada la columna Embarazo de la carta. En la ficha del plato, la etiqueta «No apto embarazo» y el buscador siguen igual.
- Se mantiene la columna Cerdo, también solo en azul.

## v226 — Cerdo
- Nuevo aviso «Cerdo» (para clientes musulmanes). No es un alérgeno.
- Se marca en la producción (casilla «Lleva cerdo o derivados») o en «Y lleva» terminando la línea con «(cerdo)», p. ej. «Bacon (cerdo).». El paréntesis no se ve en la ficha.
- El plato lo hereda: tarjeta «Cerdo» en la ficha con de dónde viene, y etiqueta automática «Lleva cerdo» (como «No apto embarazo»).
- Buscador: «sin cerdo», «halal» o «musulmán» quitan lo que lleva cerdo.
- Carta de alérgenos (PDF e imprimir): columna Cerdo, azul si lo lleva y naranja si se puede quitar. También en la lista de Utilidades → Alérgenos.

## v225
- **Carta de alérgenos más compacta:** cabecera y pie más bajos, filas algo más estrechas y columna del plato más ancha (menos nombres a dos líneas). La carta completa pasa de 3 a 2 páginas con el mismo tamaño de letra prácticamente.

## v224
- En la ficha del plato, la sección «Se compone de» pasa a llamarse «Producciones» (lo de «Y lleva» también forma parte del plato).

## v223
- **Carta de alérgenos:** el nombre vertical «Frutos de cáscara» ya no se sale por arriba de la cabecera azul (se encoge si no cabe).

## v222
- **«Se puede quitar» fuera del editor.** El editor del plato vuelve a ser como antes: sin botones de «Se puede quitar» ni riesgos de embarazo por línea. Lo que se puede quitar se decide en la nota de Obsidian «Se puede quitar» y se pasa a la base de datos; la carta de alérgenos con colores y la columna Embarazo siguen funcionando igual.

## v221
- **Quitados los «Pesos de ración» del plato** (del editor, de la ficha y del recetario). El peso de la ración va ahora escrito en la descripción del plato. La tabla de Utilidades → Pesos sigue igual. (La columna weight_ids se conserva en la base de datos, sin uso.)

## v220
- **«Se puede quitar» solo en el editor del plato.** La ficha del plato vuelve a ser como antes (sin botones). En el editor, además de las líneas de «Y lleva», hay una tarjeta «Producciones: ¿se puede quitar?» con un botón por producción; se guarda al pulsar Guardar.

## v219
- **«Se puede quitar».** En la ficha del plato (admin), cada producción tiene un botón «Se puede quitar», y en el editor cada línea de «Y lleva» tiene el suyo y sus propios riesgos en embarazo (sustituye al selector general de riesgos de «Y lleva»). Al tocar un alérgeno en la ficha se ve si viene de algo que se puede quitar. (Nuevas columnas removable en recipe_productions y lleva_meta en recipes.)
- **Carta de alérgenos con colores.** Círculo azul: lo lleva. Aro naranja: lo lleva, pero se puede preparar sin él. Columna Embarazo: «Apto» (verde), «Sin …» (ámbar, apto quitando lo indicado) o «No apto» (rojo). Leyenda arriba y aviso en rojo: aunque figure que se puede quitar, hay que preguntar siempre antes a cocina.

## v218
- **Limpieza.** Quitado lo que dejó de usarse al borrar etiquetas: la estrella verde de «Nuevo en carta», las franjas de color de Carnes, Aves, Pescados y Postres (siguen las de Vegetariano y Vegano), los grupos de filtro de esas etiquetas y una función y dos variables sin uso. Sin cambios visibles.

## v217
- **Recuadro «Embarazo» solo si hay riesgo.** Los platos y producciones sin riesgos en embarazo ya no muestran el recuadro ni el mensaje «Sin riesgos conocidos»: si no pone nada, es apto.

## v216
- **Etiqueta «No apto embarazo».** Es automática: la app se la pone a los platos que tienen algún riesgo en embarazo (en sus producciones o en «Y lleva») y se la quita cuando dejan de tenerlo. Se ve y se filtra como las demás etiquetas, pero no se elige a mano ni se puede borrar.
- **Carta de alérgenos:** la columna Embarazo pone «No apto» en texto en vez del punto naranja.

## v215
- **Embarazo en la carta de alérgenos.** El PDF y la versión para imprimir tienen una columna más, «Embarazo», con un punto naranja en los platos que no se recomiendan en el embarazo, y una nota al pie que explica qué significa y que carnes y pescados se pueden pedir bien hechos.

## v214
- **Embarazo.** Cada producción tiene una sección «Riesgos en embarazo» (huevo crudo o poco cuajado, queso blando o sin pasteurizar, embutido o carne curada, pescado o marisco crudo o ahumado, pescado con mucho mercurio y alcohol sin evaporar), y «Y lleva» tiene la suya. La ficha del plato los suma en un recuadro «Embarazo»: «Sin riesgos conocidos en embarazo» o «No recomendado en embarazo», con lo que lo causa y de dónde viene. El punto de carnes y pescados no cuenta: si es para una embarazada, se hacen bien hechos. En el buscador, «embarazo» o «embarazada» deja solo lo que no tiene riesgos. (Nuevas columnas preg_risks en productions y extra_preg_risks en recipes.)

## v213
- **Pesos de ración en la ficha del plato.** Nuevo recuadro «Pesos de ración» con los pesos de la tabla de Pesos que lleva cada plato (por ejemplo, Lomo de bacalao: Bacalao 200 g · Arroz limón 120 g). Si se cambia un peso en Utilidades, se cambia solo en el plato. En el editor se eligen con botones. También salen en el recetario PDF. (Nueva columna weight_ids en recipes.)

## v212
- **Carta de alérgenos para enviar o imprimir.** En Utilidades → Alérgenos: elige toda la carta, Room service o Menú infantil y pulsa «PDF» (se comparte por WhatsApp, correo… o se descarga) o «Imprimir» (impresora o «Guardar como PDF»). Es una tabla de platos con los 14 alérgenos, con los datos actuales, la fecha y un aviso para consultar al personal. No incluye los fuera de carta.

## v211
- **Timer en la cabecera.** Con el panel cerrado, el timer que antes acaba se ve arriba, entre el nombre de la app y «Próximos eventos» (antes era una burbuja abajo a la izquierda). En la tablet sale con nombre y número de timers; en el móvil, icono y tiempo (para que quepa, se oculta el icono de la app mientras hay timer). Se pone naranja el último minuto y al tocarlo se abre el panel.

## v210
- **Botones de la cabecera más grandes en el móvil** (44 × 40 px).
- **Flecha flotante de volver:** solo aparece al subir por la ficha, para no tapar el texto mientras se lee.
- **Admin:** cuenta «Platos en carta · N fuera» en vez del total; el botón de admin dice «Salir de admin».
- **Utilidades:** se oculta el buscador de platos, que no filtraba nada de esas pestañas.
- **Recetario PDF:** sin emojis ni símbolos que salían mal, y con el precio de cada plato.
- **Precio mal escrito:** el campo se pone en rojo y avisa de que así no se guarda.
- **Arranque más rápido:** el generador de PDF y el reproductor de radio HLS se descargan solo cuando hacen falta.

## v209
- **Fuera las «raciones».** La lista de producciones y el recetario en PDF ya no muestran raciones: era un dato antiguo que no se podía editar y valía 4 casi siempre.

## v208
- **Casilla «Sin producciones»** del editor de plato, alineada con su texto.
- **Mensaje cuando no hay resultados** según el caso (etiquetas, búsqueda o las dos), con botón «Quitar etiquetas».
- **Buscador:** las palabras de 1-2 letras solo cuentan al principio de una palabra («té» ya no saca tomate ni aceite); Enter cierra el teclado en vez de hacer un salto de línea; al pegar, se pega en una sola línea.
- **Cajas de texto que crecen solas** (Y lleva, descripción, pasos…): ya no se corta lo escrito.
- **Vincular producciones:** buscador por nombre y las ya vinculadas salen primero.
- **Etiquetas de plato fuera de producciones:** Opción vegana, Opción vegetariana, Fuera de carta, Nuevo en carta, Room service y Menú infantil ya no salen en el editor ni en el filtro de producciones.
- **Número de eventos:** cuenta los nuevos o, si no hay, los de hoy; ya no el total.
- **Burbuja del timer:** con el panel cerrado, abajo a la izquierda se ve el timer que antes acaba y cuánto le falta; al tocarla se abre el panel.
- **Tablet en vertical:** la lista usa todo el ancho, con tres columnas.

## v207
- **La lista vuelve a donde estabas.** Al salir de una ficha (flecha o botón atrás), Platos y Producción vuelven a la misma posición; antes saltaban arriba del todo.
- **Guardar sin pisar a otro dispositivo.** Al guardar un plato o una producción se leen los datos actuales y se guardan solo los campos que has cambiado tú; lo que haya cambiado otro dispositivo se respeta. Si los dos habéis cambiado el mismo campo, pregunta antes. Si lo han borrado mientras lo editabas, ofrece volver a crearlo.
- **Aviso de sonido de los timers.** Tras recargar o reabrir la app con timers en marcha, sale un aviso arriba para tocar la pantalla y desbloquear el sonido; si un timer suena sin sonido, el aviso sale en rojo.

## v206
- **Buscador nuevo.** Busca en el nombre, las etiquetas, la descripción, «Y lleva», las producciones y sus ingredientes. Las palabras valen en cualquier orden («angus burger»). Primero salen los que lo tienen en el nombre.
- **«sin …» en el buscador.** «sin gluten», «sin lácteos», «sin frutos secos»… quitan los platos con ese alérgeno; «sin cebolla» quita los que la nombran. Se pueden combinar («sin gluten sin lácteos ensalada»).
- **Erratas.** Si no sale nada, prueba con palabras parecidas («hamburgesa»).
- **Por qué sale.** Si un plato sale por algo que no está en su nombre, la tarjeta lo dice en pequeño («Encontrado en: ingrediente»).

## v205
- **Etiqueta «Opción vegetariana».** Va en el grupo de dieta. Al filtrar por Vegetariano salen también los veganos y las opciones vegana y vegetariana.

## v204
- **Filtro de etiquetas por grupos.** Las etiquetas del mismo grupo suman y las de grupos distintos se cruzan. Grupos: dieta (Carnes, Aves, Pescados, Vegetariano, Vegano, Opción vegana), tipo (Postres, Ensaladas, Sopas y salsas), servicio (Menú infantil, Room service) y estado (Nuevo en carta, Fuera de carta). Ej.: Vegano + Opción vegana = cualquiera de las dos; Vegano + Room service = veganos de room service.

## v203
- **Filtro por varias etiquetas.** En Platos y en Producción se pueden activar varias etiquetas a la vez: salen los que tienen todas (por ejemplo, Vegano + Room service).
- **Vegano incluye «Opción vegana».** Al filtrar por Vegano salen también los platos que son veganos quitando un ingrediente, con su etiqueta a la vista.

## v202
- **Ejemplo de «Y lleva» con paréntesis.** El texto de ayuda de la casilla ahora dice «Pan de aceite (gluten).», para recordar el formato.

## v201
- **«Y lleva» dice de qué línea viene cada alérgeno.** Cada línea puede acabar con sus alérgenos entre paréntesis («Burrata (lácteos).»). En la ficha y en el PDF el paréntesis no se ve; al tocar un alérgeno sale «Y lleva: Burrata». Los alérgenos del plato siguen siendo los marcados en la casilla de «Y lleva». El editor avisa si algo marcado no tiene línea o al revés.

## v200
- **Precio de carta en los platos.** Se ve en la tarjeta de la lista y en la ficha del plato, y se edita en el editor («Precio en carta (€)»). Los platos sin precio (menú infantil, otras cartas) no muestran nada.

## v199
- **La cabecera de las ventanas (título y ✕) se queda fija arriba** al desplazar listas largas, como el aviso de partidos y conciertos. Ya se puede cerrar sin volver arriba.

## v198
- **Editor de plato: quitada la sección «Alérgenos marcados a mano».** Los alérgenos salen ahora de las producciones y de «Y lleva». Los que ya estaban marcados a mano en algunos platos se conservan y se siguen sumando en la ficha y en Alérgenos, pero ya no se editan desde la app.

## v197
- **Los avisos de partidos y conciertos se pueden configurar hasta 90 días de antelación** (antes el máximo era 30). Se cambia en Admin → Partidos y conciertos → «Días de antelación».

## v196
- **En la ficha del plato, al tocar un alérgeno sale de dónde viene** (producción, «marcado en el plato» o «Y lleva»), igual que en la pestaña Alérgenos de Utilidades.

## v195
- **Nuevo apartado «Y lleva»** en los platos, para lo que lleva el plato y no es una producción (pan de aceite, tostas…). Es un texto libre, con sus **propios alérgenos** marcables, que se suman a los del plato. En la ficha sale debajo de «Se compone de», y solo si tiene algo escrito. Se edita en «Editar plato». Aparece también en el PDF y en el origen de los alérgenos de la pestaña Alérgenos.

## v194
- **Botón de instalar arriba a la derecha** (junto a actualizar y tema). Solo aparece si el navegador permite instalar la app y no está ya instalada.

## v193
- **Cerrar sesión en este dispositivo para todos**, sin necesidad de ser admin: enlace discreto al pie de cada pantalla, debajo de la firma. Pide confirmación y después vuelve a pedir la contraseña.

## v192
- Ajustes → Sistema: nuevo botón **«Cerrar sesión en este dispositivo»**, que cierra la sesión de cocina y la de administrador y vuelve a pedir la contraseña (útil si se presta o se deja de usar un dispositivo).

## v191
- **Aviso para instalar la app.** Tras iniciar sesión, si el navegador permite instalarla y aún no lo está, sale un mensaje con el botón **Instalar** y «Ahora no» (que lo oculta 7 días). Explica que también se puede usar desde el navegador, pero instalada es más cómoda. No sale si ya está instalada.

## v190
- Pestaña Alérgenos en pantalla táctil: **basta un toque** en el alérgeno para ver de qué producción viene (se ve unos 4 segundos). Ya no hace falta mantener pulsado.

## v189
- Pestaña Alérgenos en pantalla táctil: el globo de origen **ya no desaparece al instante** al mantener pulsado. Se queda hasta que tocas en otro sitio (o 5 s después de soltar).

## v188
- Pestaña **Alérgenos**: al pasar el ratón (o mantener pulsado en pantalla táctil) sobre un alérgeno sale **de qué producción viene** en ese plato (y si está marcado en el plato).

## v187
- Pestaña **Alérgenos** (Utilidades): pasa a ser **solo informativa**. Ya no se pueden añadir ni quitar alérgenos desde ahí, ni siquiera como admin. Los alérgenos se cambian en la producción o en la ficha del plato.

## v186
- Pestaña **Alérgenos**: ahora el admin puede **quitar también los alérgenos que vienen de una producción**, solo en ese plato (la producción y los demás platos no cambian). Cada plato guarda su lista de alérgenos quitados (columna nueva `allergens_excluded` en `recipes`). La ficha del plato y el PDF respetan esos cambios.

## v185
- Tablet en horizontal: la lista de **Platos** muestra **4 fichas por fila** (antes 3), con fichas algo más compactas. Solo afecta a pantallas de 900 a 1399 px de ancho; el monitor grande no cambia.

## v184
- En la ficha del plato, la sección y el campo «Nota de emplatado» pasan a llamarse **«Descripción»** (también en el PDF). Los textos ya escritos se conservan.

## v183
- Pestaña Alérgenos: cada alérgeno sale con su **nombre escrito** junto al icono, para que no se confundan los parecidos (apio/sésamo, soja/altramuces, cacahuetes/frutos de cáscara).

## v182
- Utilidades: nueva pestaña **Alérgenos** (a la derecha de Pedidos) con la lista de platos y sus alérgenos. Si estás como admin, tocas un plato y marcas o quitas alérgenos (se guardan en el plato). Los que vienen de una producción salen con 🔒 y se cambian en la producción. Sin sesión de admin es solo lectura.

## v181
- El botón de mostrar/ocultar «Fuera de carta» ahora vale para **todos los dispositivos** (se guarda en la base de datos, no en cada móvil). Se recoge solo al abrir la app y al refrescar.

## v180
- Ajustes → Sistema: botón para **mostrar u ocultar los platos «Fuera de carta»**. Por defecto están ocultos en la lista de Platos (no se borran). Si tocas el chip «Fuera de carta» del filtro, se ven igualmente. Se guarda por dispositivo.

## v179
- Nueva etiqueta **Nuevo en carta** con una **estrella verde** en la esquina superior izquierda de la foto, para los platos que entran en la carta.

## v178
- El lazo negro de "Fuera de carta" es más grande.

## v177
- Nueva etiqueta **Fuera de carta** con un **lazo negro** sobre la foto del plato. Marcados 8 platos que salen de la carta (caldo de ave, carrilleras de cerdo, gazpachos, kafta, merluza con bimi, pollo tajine, salmorejo y tarta va cade). No se ha borrado ninguno.

## v176
- Quitada la nieve (ya pasó la Navidad... o no hace falta). La app queda sin ningún efecto de temporada.

## v175
- Pantallas grandes: la lista de platos y producciones y la cabecera ocupan todo el ancho del monitor, sin franjas vacías a los lados.

## v174
- Casilla "Sin producciones" en el editor del plato: si se marca, el plato deja de mostrar el aviso naranja (en la lista y en la ficha pone "Este plato no lleva producciones"). Nueva columna recipes.no_productions.

## v173
- Franja de color de los platos a la mitad de ancho (3 px).

## v172
- Fuera el tinte de fondo. Prueba nueva: franja de color a la izquierda de cada plato según su etiqueta (con varias etiquetas, la franja se parte en tramos).

## v171
- Prueba: las tarjetas de los platos llevan un tinte suave según su etiqueta (Carnes rojo, Aves amarillo, Pescados azul, Vegetariano/Vegano verde, Postres rosa). Con dos etiquetas, degradado entre ambos colores.

## v170
- Filtro de etiquetas: "Vegetariano" muestra también los platos y producciones con la etiqueta "Vegano" (los veganos ya no llevan las dos).

## v169
- Navegación: la flecha "Volver" de un plato o una producción lleva a la pantalla anterior (igual que el atrás del móvil).
- Los iconos de abajo "Platos" y "Producción" llevan siempre a su pantalla principal, aunque haya un plato o una producción abiertos.

## v168
- Los platos sin foto muestran una imagen genérica ("imagen disponible próximamente") en la lista y en la ficha, hasta que se suba la suya.
- Firma discreta "App creada por Rubén Bejarano" al pie de las pantallas y en la de acceso.

## v167
- Revisión general tras los últimos cambios: sin errores en platos, producciones, utilidades, timer, radio, admin ni PDF.
- La barra de estado del móvil ahora va a juego con la barra de arriba (blanca en modo claro, azul noche en oscuro); antes en modo claro salía azul oscuro.
- Datos: quitada una línea de ingrediente vacía en Salsa kalamara y un espacio sobrante en el nombre de Burger Angus.

## v166
- Eliminados los modos de temporada (Navidad, Halloween, Orgullo, Semana Santa): ya no hay ajuste en Admin ni colores/decoración/alarmas de temporada. Se acabó también la señal horaria de campanilla.
- La nieve se queda como decoración fija (js/nieve.js), igual que estaba. Se quita a mano cuando toque.

## v165
- Producciones en pantallas anchas: la lista pasa a una rejilla de filas del mismo ancho en vez de tarjetas sueltas pegadas a la izquierda.

## v164
- Plato y producción ya se distinguen a primera vista: la zona de Producciones tiene su propio color (verde azulado), con la pestaña inferior a juego.
- Lista de producciones en filas compactas sin foto: raciones, número de ingredientes y en cuántos platos se usa (o «Sin plato»).
- Cinta fija arriba de cada ficha («PLATO» o «PRODUCCIÓN»). En el plato, la sección se llama «Se compone de»; en la producción, «Se usa en».


## v163
- **El plato ya no tiene receta propia.** En Platos se ve el plato con su foto; al entrar se ven su foto, etiquetas, la lista de producciones, una nota de emplatado que puedes escribir y los alérgenos (suma de los de todas sus producciones).
- Cada producción mantiene sus propios ingredientes, pasos, raciones y alérgenos.
- Un plato sin producciones muestra un aviso («Sin producciones») en la lista y en su ficha.
- Editor del plato: solo foto, nombre, etiquetas, nota de emplatado y alérgenos marcados a mano (los de las producciones se suman solos).
- Datos: las recetas con ingredientes que no tenían producción (Caldo de ave, crema de verduras, Sandwich mixto y Pechuga de pollo) se han convertido en una producción con el mismo nombre y ya están enlazadas a su plato. La descripción antigua de cada plato pasó a la nota de emplatado. No se ha borrado ningún dato: los ingredientes y pasos antiguos siguen guardados.
- El PDF del recetario sigue la misma estructura (plato: producciones, emplatado y alérgenos).


## v162
- Pesos y cantidades de ingredientes (recetas y producciones): Inter, más grande y con más contraste.


## v161
- Modo claro: barras de arriba y abajo claras (antes quedaban oscuras en Navidad). Se quita el azul noche de v160; en Navidad claro las barras son claras con filo dorado.


## v160
- Modo claro: barras de arriba y abajo en el mismo azul noche que el oscuro.


## v159
- Modo claro: paleta azul corporativo (acento azul Novotel, fondos azul muy claro), coherente con el oscuro. Navidad claro: acento azul petróleo.


## v158
- Nombres de plato menos gruesos (peso 600) y sin espaciado extra, para leerse mejor con Montserrat.


## v157
- Modo oscuro: paleta mucho más cerca del azul corporativo (azul-violeta suave de acento y fondos azul noche). Navidad oscuro: verdes pasan a azul petróleo, manteniendo dorado y rojo.


## v156
- Tipografía Montserrat (la de Novotel) en títulos, nombre de la app, chips, botones y barra inferior; el texto de lectura sigue en Inter.


## v155
- Navidad: la señal horaria ya no es el «jo jo jo»; ahora una campanilla suave de tres notas.
- Navidad: la nieve baja al 50%.


## v154
- Navidad (oscuro): verdes más azulados también en el modo Navidad, que tiene su propia paleta (antes el cambio no se veía).


## v153
- Modo oscuro: primario hacia azul-verdoso suave, inspirado en el azul corporativo Novotel (sin llegar a azul).


## v152
- Modo oscuro: verdes un paso más azulados.


## v151
- Modo oscuro: verdes algo más azulados (primario y contenedor), cambio suave.


## v150 — «Jo jo jo» cada hora en Navidad

### Añadido
- Con el modo Navidad activo y la app abierta, **cada hora en punto suena un «jo jo jo» de Papá Noel** con cascabeles, a modo de señal horaria. Voz sintetizada (sin archivos de audio). No suena si hay una alarma sonando ni si el navegador aún bloquea el audio (hace falta haber tocado la pantalla una vez).
- Admin → Sistema → Modo de temporada: con Navidad activo aparece el botón «🔔 Probar el jo jo jo».

---

## v149 — Sonido de los temporizadores más fiable

### Cambiado
- Las melodías de serie (tono clásico, Jingle Bells, Dies Irae) ya no se programan como cientos de osciladores por adelantado; se preparan una vez en un buffer de audio y suenan en bucle con un único nodo. Misma melodía y timbre casi idéntico, pero mucho menos carga para el PC, sin dependencia de que la pestaña esté dormida y sin cortes por saturación.
- Motivo: desde v147 Jingle Bells es la melodía predeterminada en Navidad y es bastante más pesada que el tono clásico (unos 60 osciladores por vuelta × 10 vueltas programadas).

---

## v148 — Alarma de Navidad más amable

### Cambiado
- El fondo de la alarma/temporizador en Navidad deja de ser el Papá Noel sangriento y pasa a ser una **ilustración nocturna**: el trineo con renos cruzando una luna llena sobre un pueblo nevado con casas encendidas, abetos con lucecitas, estrellas que titilan y nieve suave. El botón de parar es ahora verde y sin parpadeos fuertes.

---

## v147 — Villancico en el modo Navidad

### Añadido
- Con el modo Navidad activo, la melodía predeterminada de los timers y alarmas nuevos pasa a ser **«Jingle Bells»** (el villancico de serie). Al quitar el modo vuelve la predeterminada de siempre. Los timers ya creados y la melodía que elijas a mano no cambian.

---

## v146 — Gorro de Papá Noel rediseñado

### Cambiado
- Nuevo gorro de Papá Noel para el disco de la radio (Navidad): con volumen, brillo, pliegue y pompón, y colocado **encima del borde del disco**, inclinado, para que parezca puesto y no flotando.

---

## v145 — Gorro de Papá Noel en la radio

### Añadido
- Con el modo Navidad activo, el disco del reproductor de la radio lleva un **gorro de Papá Noel**. El gorro se queda quieto mientras el disco gira, y desaparece al quitar el modo.

---

## v144 — Un poco menos de nieve

### Cambiado
- Navidad: otro cuarto menos de copos (mínimo 16, máximo 42 a la vez).

---

## v143 — Adorno de abajo en Navidad

### Cambiado
- En Navidad, los circulitos blancos sobre el menú de abajo se cambian por una **ramita de acebo con bayas rojas y bolitas**, fina y sin estorbar.

---

## v142 — Menos nieve en Navidad

### Cambiado
- El modo Navidad lleva un 20 % menos de copos (mínimo 22, máximo 56 a la vez).

---

## v141 — Navidad más tranquila

### Cambiado
- El modo Navidad ya no lleva muñequitos (trineo, reno, muñeco de nieve, hombre de jengibre). Se queda con la nieve, la guirnalda de luces, las bolas colgando, la nieve acumulada abajo y el Papá Noel de la alarma.
- En Navidad el botón del ojo no se muestra, porque ya no hay muñequitos que ocultar.

---

## v140 — Spotify quitado

### Eliminado
- Se quita por completo la lista de Spotify (v138–v139): campo de Admin, tarjeta en Radio, estilos y sincronización. No queda nada en la app.

---

## v139 — Spotify más claro

### Cambiado
- La tarjeta de Spotify explica qué hacer si solo suena 30 s (iniciar sesión dentro del reproductor) y el botón «Abrir en Spotify» es ahora verde y más visible.

---

## v138 — Lista de Spotify

### Añadido
- **Admin → Sistema → Lista de Spotify**: el admin pega el enlace de una lista y se guarda para todos los dispositivos (`app_settings.spotify_playlist`, sin SQL). Se puede quitar.
- En la pestaña **Radio** aparece una tarjeta desplegable "Lista de Spotify" con el reproductor de Spotify y un botón "Abrir en Spotify". Si no hay lista, no se ve nada.
- Nota: Spotify solo reproduce 30 s por canción en el reproductor incrustado si no hay sesión de Spotify iniciada en ese navegador.

---

## v137 — Botón para ocultar los muñequitos

### Añadido
- Con un modo de temporada activo aparece un **botón (ojo) arriba a la derecha** para ocultar o mostrar solo los muñequitos que cruzan la pantalla, sin quitar el modo (colores, velas, nieve, etc. se quedan). Sin modo activo el botón no se ve. Se recuerda en cada dispositivo.

---

## v136 — Modo Semana Santa

### Añadido
- **Nuevo modo de temporada: Semana Santa 🕯️** (Admin → Sistema → Modo de temporada; es exclusivo con los demás y se activa en todos los dispositivos).
- Colores morado y oro, **colgaduras de terciopelo con flecos y borlas** bajo la barra de arriba y **velas encendidas** sobre el menú de abajo.
- **Incienso** que sube y **pétalos** de clavel y azahar que caen, sin tapar la app.
- Por la pantalla: **nazarenos en procesión** con cirios, un **paso de palio** con costaleros que cruza de vez en cuando, un **tambor** de la banda, **palomas** con rama de olivo y una **torrija** saltarina.
- **Alarma**: procesión nocturna con luna, campanario con campana, paso de palio y nazarenos con velas.

---

## v135 — Más personajes en el Orgullo

### Añadido
- **Modo Orgullo: dos personajes más por la pantalla**, como en el desfile: un **chico con arnés y tirantes de cuero** (camiseta blanca, gorra de cuero, bigote, gafas de sol y botas) que camina balanceando los brazos, y una **drag queen** con peluca azul altísima, corona, abanico rosa, boa turquesa, vestido de lentejuelas y tacones, que desfila como en una pasarela.

---

## v134 — Modo Orgullo

### Añadido
- **Nuevo modo "Orgullo" 🏳️‍🌈** con su propio interruptor en Admin → Sistema → Modo de temporada, junto a Halloween y Navidad (sigue habiendo solo uno activo a la vez, para todos los dispositivos). Inspirado en la fiesta del Orgullo de Madrid:
  - Colores violeta noche con **franja arcoíris** arriba y abajo, botones y fichas en degradado rosa-violeta-azul; versión clara y oscura.
  - **Banderines de colores** colgando bajo la barra de arriba, como en las calles de Chueca, que se mecen.
  - **Confeti** cayendo (rectángulos que giran, redondos, serpentinas y corazones), sin tapar nada ni bloquear toques.
  - **Una carroza** con bola de discoteca, altavoces, arco de globos, bandera y tres bailarines, que cruza la pantalla de vez en cuando; **globos** que suben; un **abanderado** que camina con su bandera arcoíris y una **bailarina con boa y abanico**.
  - **Alarma del timer**: fiesta ante la Puerta de Alcalá iluminada en arcoíris, con bola de discoteca balanceándose, haces de luz de colores, banderas ondeando, confeti y el público bailando con los brazos en alto.

---

## v133 — Criaturas de Navidad

### Añadido
- **Navidad: trineo de Papá Noel y más criaturas**, como los fantasmas y los gatos de Halloween: un **trineo con dos renos** (el de delante con la nariz roja encendida) que cruza el cielo cada poco con una estela de brillos, un **reno** que camina, un **muñeco de nieve** con sombrero y bufanda que se bambolea y un **hombre de jengibre** que corre por abajo.

---

## v132 — Modos de temporada: Halloween y Navidad desde Admin

### Añadido
- **Interruptores de Halloween y Navidad en Admin → Sistema → "Modo de temporada".** Solo puede haber uno activo (al encender uno se apaga el otro) y se guarda en Supabase (`app_settings`, clave `seasonal_mode`), así que se activa y se desactiva **en todos los dispositivos**. Los demás móviles y el monitor lo recogen solos: al abrir la app, al volver a ella, cada 2 minutos y al instante si Realtime está activado para `app_settings`. No hace falta ningún SQL: usa la misma tabla que el resto de ajustes.
- **Modo Navidad completo:**
  - Colores rojo, verde y dorado: barras de arriba y abajo en verde abeto con filo dorado, botones rojos, fichas activas en verde; versión clara y oscura.
  - **Guirnalda de luces** que parpadean bajo la barra de arriba, con unas bolas colgando que se balancean, y nieve acumulada sobre el menú de abajo.
  - **Nevada** con copos de cuatro formas (redondos, estrella, cristal con ramitas y hexágono) y tamaños distintos; entre 28 y 70 según el tamaño de la pantalla, sin tapar nada ni bloquear toques. **Se mueve también en el monitor de Windows** aunque tenga activado "reducir animaciones".
  - **Alarma del timer: Papá Noel sangriento** de fondo cuando se acaba el tiempo, con un cuchillo ensangrentado que se balancea, manchas de sangre por el traje y la barba, ojos rojos que brillan, gotas que caen y algún parpadeo de luz. El nombre del timer y la cuenta salen en blanco con brillo rojo.

### Cambiado
- **Halloween ya no es fijo**: pasa a ser uno de los dos modos y se activa o desactiva desde el mismo sitio. Mientras no elijas nada sigue puesto como hasta ahora; en cuanto toques cualquiera de los interruptores se guarda tu elección.
- Cada modo se carga solo cuando está activo y se descarga por completo al apagarlo (dibujos, colores, color de la barra de estado del móvil y fondo de la alarma).

---

## v131 — Quitado el botón 👻

### Arreglado
- **Halloween: eliminado por completo el botón 👻 de los dibujos.** En la v130 se quedó sin función (por un error mío al limpiar, sus reglas se borraron pero el botón seguía ahí). Ya no hay botón ni código suyo.

---

## v130 — Halloween más sobrio

### Cambiado
- **Halloween: quitados los nombres, los zombis (incluida la escena de la mordedura), las calabazas y las arañas.** Quedan solo murciélagos, fantasmas, gatos negros y calaveras, en poca cantidad para que no ocupen la pantalla (8 en total, pequeños y por separado).

### Añadido
- **Calaveras flotando** con los ojos encendidos y la mandíbula que castañetea; segundo gato negro.

---

## v129 — Mario, el zombi con estilo (Halloween)

### Añadido
- **Halloween: nuevo zombi "Mario"**, con gafas de sol, diadema y bufanda arcoíris, labios pintados, brillos y andar chulo. Cruza por abajo con los demás y lleva su nombre encima.

---

## v128 — Grisel (Halloween)

### Añadido
- **Halloween: el hombre que huye del zombi (y acaba mordido) se llama Grisel**, con su placa de nombre como el resto.

---

## v127 — Interruptor de dibujos (Halloween)

### Añadido
- **Halloween: botón 👻 arriba, junto a "Próximos eventos", para activar o desactivar los dibujos** (criaturas, arañas y rayos). Solo afecta a los dibujos: los colores se quedan. Se recuerda en cada dispositivo.

### Cambiado
- Quitada la barra de vida roja bajo los nombres de los dibujos.

---

## v126 — Nombre del gato (Halloween)

### Añadido
- **Halloween: el gato negro se llama Elena** (placa con su nombre encima, como el resto).

---

## v125 — Nombres de fantasmas y calabazas (Halloween)

### Añadido
- **Halloween: nombres sobre fantasmas y calabazas**, igual que los zombis. Fantasmas: Lucho, Alejandro y Alfredo (hay un fantasma más). Calabazas: Carmen y Luis (hay una calabaza más).

---

## v124 — Nombres de zombis (Halloween)

### Añadido
- **Halloween: los zombis llevan su nombre encima, como en un videojuego** (placa oscura con barra de vida roja): Emerson, Virginia y Rubén (el que persigue y muerde). Se quita junto con el resto del modo Halloween.

---

## v123 — Zombi que muerde (Halloween)

### Añadido
- **Halloween: escena del zombi que persigue a una persona.** De vez en cuando cruza la pantalla por abajo: la persona corre asustada, el zombi la alcanza, la muerde (sangre y "¡AAAH!") y se la lleva convertida en zombi. Aparece unos 35 s cada 2 minutos. Se quita junto con el resto del modo Halloween.

---

## v122 — Alarma terrorífica (Halloween)

### Añadido
- **Halloween: ventana del timer/alarma terrorífica al sonar.** Cuando se acaba el tiempo, el fondo pasa a ser una escena de terror: calavera que respira con ojos rojos que brillan, luna de sangre, murciélagos, árboles muertos, tumbas, niebla y sangre goteando arriba, con algún parpadeo de luz. El nombre del timer sale en blanco con brillo rojo para que se siga leyendo. Se quita junto con el resto del modo Halloween.

---

## v121 — Auditoría y limpieza

### Arreglado
- **Monitor del PC: las criaturas de Halloween no se movían.** Windows suele traer activado "reducir animaciones" y la app las dejaba quietas. Ahora se mueven siempre; con esa opción activada solo se quita el destello de pantalla del rayo (el rayo aparece y se apaga suave). También se corrige que algunas criaturas empezaban su recorrido desplazadas.
- **Modo claro con Halloween:** el nombre "RubenceChef" de la barra de arriba no se veía (texto oscuro sobre fondo negro).
- **Botón "atrás" tras guardar o cancelar un editor:** había que pulsarlo dos veces (la primera volvía a la misma ficha). Ahora va directo a donde estabas antes.
- **Editar una producción abierta desde un plato:** al guardar, "Volver" ya no te manda a la lista de producciones, sino al plato del que venías.
- **Comentarios en Admin:** al borrar uno, el aviso decía "Eliminar aviso"; ahora dice "Eliminar comentario".
- **Conversor y regla de tres:** los decimales salen con coma (1,5) como en el resto de la app, y las cantidades muy pequeñas ya no se redondean a 0 (1,5 g = 0,0015 kg).
- **Salmueras:** los tiempos de más de una hora salen con coma (1,5 h).
- **Buscador:** usaba otra tipografía distinta a la del resto de la app.
- **Etiquetas:** ya no se puede crear dos veces la misma.
- El refresco automático en segundo plano ahora también recoge el ajuste de "días de antelación" de los avisos y la fecha de la última copia hecha desde otro dispositivo.

### Cambiado
- Textos unificados: "Plato" en vez de "Receta" (editor, avisos y estadística de Admin) y "Artículo" en vez de "Materia prima" en Pedidos.
- Botones de solo icono con nombre para el lector de pantalla (editar, borrar, cambiar grupo, marcar artículo…).
- La librería de Supabase va fijada a una versión concreta (2.117.3) para que una actualización suya no pueda romper la app sin avisar.

### Limpieza interna
- Código muerto eliminado (variables y funciones sin uso, bloque del service worker comentado, script de modo oscuro duplicado en index.html, estilos sin uso).
- Estilos repetidos fusionados (29 reglas duplicadas de varias versiones). Comprobado con capturas antes y después: el aspecto es idéntico.
- Funciones repetidas unificadas (iconos de eventos, fecha de hoy, normalización de datos) y comentarios desactualizados corregidos.

---

## v120 — Changelog dentro de la app

### Añadido
- **Admin → Sistema → "Changelog de la app":** con la sesión de admin iniciada se puede consultar la lista completa de cambios, por versiones plegables (la más reciente abierta).

---

## v119 — Quitada la lista de broma

### Eliminado
- Se quita por completo "Cosas que me importan una mierda": el botón de la barra de arriba, su ventana y todo su código.

---

## v118 — Rayos en Halloween

### Añadido
- De vez en cuando (cada 15-40 s) cae un rayo con un destello suave. Con "reducir movimiento" activado en el móvil no hay destellos.

---

## v117 — Modo Halloween 🎃

### Añadido
- **Modo Halloween fijo (temporal):** colores naranja, rojo y negro en toda la app (modo claro y oscuro), barras de arriba y abajo negras con filo naranja y botones principales en degradado naranja→rojo.
- **Criaturas por la pantalla:** murciélagos que aleteando cruzan volando, fantasmas flotando, zombis y un gato caminando, una calabaza saltarina y arañas colgando de su hilo. Dibujadas en SVG, van por encima del contenido pero sin bloquear ningún toque, y se quedan quietas si el móvil tiene activado "reducir movimiento".
- **Para quitarlo:** borrar `css/halloween.css`, `js/halloween.js` y sus dos líneas en `index.html`.

---

## v116 — Usabilidad: botones más fáciles de pulsar

### Cambiado
- "Volver" y "Cancelar" tienen una zona de pulsación de 44 px (antes 19).
- Pedidos: el círculo de "sin marcar" se ve claramente.
- Menú de abajo: etiquetas un poco mayores (11 px).
- Filtros (chips), pestañas, nombre y melodía del timer: más altos (36 px).
- Detalle de producción: el campo del multiplicador tiene etiqueta y teclado numérico.
- Utilidades → Pedidos: ya no hay dos buscadores; queda solo el de Pedidos.
- Radio: barra de volumen más gruesa y con el control más grande.

---

## v115 — Admin reorganizado, etiquetas ordenables y aviso de copia de seguridad

### Añadido
- **Etiquetas ordenables:** cada etiqueta en Admin → Etiquetas tiene flechas para subir y bajar. El orden se guarda y es el que salen en filtros y editores.
- **Aviso semanal en rojo:** cada lunes a las 08:30 sale un banner rojo arriba del todo (solo con sesión de admin) recordando la copia de seguridad de las recetas, con el botón "Hacer la copia ahora" que lleva directo. Desaparece cuando se guarda o comparte el PDF; la ✕ lo oculta hasta mañana. La fecha de la última copia se guarda en Supabase (`app_settings.last_backup_at`).

### Cambiado
- **Admin pasa de 6 a 5 pestañas:** Comentarios, Avisos, Etiquetas, **Sonido** (radio + melodías) y **Sistema**.
- **Sistema** reúne copia de seguridad (recetario en PDF, que sale de Fotos), optimizar fotos y "Actualizar la app en todos los dispositivos" (antes estaba suelto arriba del todo).

---

## v114 — Cosas que me importan una mierda

### Añadido
- **Nuevo botón en la barra de arriba, junto a "Próximos eventos": "Cosas que me importan una mierda".** Una lista manual para anotar lo que no te importa. Es una broma, así que es sencilla: se añade escribiendo y pulsando Añadir (o Enter) y se quita con la X. Se guarda solo en este dispositivo.

---

## v113 — Avisos sin repetidos

### Mejorado
- **Los avisos repetidos se reconocen aunque el nombre esté escrito distinto.** Antes solo se detectaban si el título coincidía casi palabra por palabra. Ahora se comparan las palabras que identifican el evento (artista, equipos, recinto), ignorando el relleno ("concierto", "de", "en"…), con alias de recintos (WiZink = Movistar Arena) y de equipos, siempre en el mismo día y con horas parecidas. Se aplica al importar el CSV y también a lo que se muestra: si ya hay dos avisos aprobados repetidos, solo sale uno (se queda el que más datos tiene; no se borra nada).
- **En Admin, las sugerencias pendientes marcan "⚠ Posible repetido de …"** y aparece un botón para **descartar todos los repetidos de golpe**.

---

## v112 — Platos solo con etiquetas

### Cambiado
- **Los platos ya no tienen categoría: solo etiquetas**, igual que las producciones. Desaparece el selector "Categoría" del editor y la etiqueta de color en la lista, ficha, buscador, vínculos y PDF. Las categorías que ya tenías (Carnes, Pescados…) se convierten en etiquetas con `sql/quitar-categorias-platos.sql`, sin perder nada. Ejecuta ese SQL antes de subir la app.

### Corregido
- **Al abrir una producción desde un plato, "Volver" ahora te lleva de nuevo a ese plato** (antes te mandaba a la lista de platos). Si la abres desde la lista de producciones o el buscador, sigue volviendo a donde estabas.
- **No se podían guardar producciones nuevas ("Error al guardar").** La columna antigua `category` de la base de datos seguía siendo obligatoria y la app ya no la rellena desde las etiquetas. Se arregla con `sql/arreglar-categoria-producciones.sql`. Además, el aviso de error de guardar ahora dice el motivo real.

---

## v111 — Auditoría completa

### Corregido
- **La lista de Pedidos y los comentarios salían vacíos al entrar como admin.** La app arranca con la sesión de cocina, que por seguridad recibe esas dos listas vacías; al entrar luego como admin no se volvían a pedir, así que se veían vacías hasta el siguiente refresco automático (hasta 15 min). Era justo lo que pasó con los pedidos. Ahora se cargan en cuanto entras como admin.
- **Si la sesión de admin caduca por detrás**, la app ya no enseña listas vacías como si se hubiera borrado algo: avisa y pide la contraseña.
- **El resumen de las 07:30 ya no recarga la app si estás editando algo** (antes se perdía lo escrito): espera a que termines.
- **Ni corta timers ni radio**: si suena o va a sonar un timer en menos de 20 min, o está la radio puesta, el resumen se enseña sin recargar. Antes un timer podía quedarse sin pitar tras la recarga. Lo mismo para "Actualizar en todos los dispositivos": a esos dispositivos les sale el aviso en vez de recargarse.
- **Con la pantalla de contraseña abierta**, el resumen ya no recarga la app una y otra vez (borraba la contraseña a medio escribir).
- **Botón "Actualizar" de la cabecera**: si estás editando con cambios sin guardar, ahora pregunta antes; y al recargar vuelves a la misma ficha o pestaña.
- **Colores de la app instalada** (manifest): seguían siendo los de la paleta antigua (verde azulado); ahora coinciden con los actuales.
- **La barra de estado del móvil** sigue al modo oscuro.
- **El aviso de "hay una versión nueva"**: al pulsar "Actualizar" te devuelve a la misma receta, producción o pestaña donde estabas, en vez de llevarte a Platos.

### Limpieza
- Quitado código que ya no se usaba: el botón Admin oculto, funciones de la antigua lista de pedidos automática, de la antigua ventana de radio y de un panel que ya no existe, y unas 25 reglas de estilo sin uso.
- Unificadas funciones duplicadas de escape de texto.
- README actualizado con la estructura real.

---

## v110 — El icono de la app avisa cuando estás en modo admin

### Añadido
- **El icono de "RubenceChef" (arriba a la izquierda) se rellena de color cuando estás dentro del modo admin** (y vuelve a su aspecto normal al salir), para verlo de un vistazo sin tener que entrar en el panel. Es el mismo aviso que antes daba el botón "Admin" de la cabecera, ahora en el nombre de la app.

---

## v109 — El acceso a Admin pasa al nombre de la app

### Cambiado
- **El botón "Admin" de la cabecera ha desaparecido**; ahora se entra pulsando el nombre e icono "RubenceChef" de arriba a la izquierda (hace exactamente lo mismo: pide la contraseña la primera vez, y una vez dentro lleva directo al panel). La barra de arriba queda con más aire.

---

## v108 — Actualizar la app en todos los dispositivos desde Admin

### Añadido
- **Nuevo botón en Admin: "Actualizar la app en todos los dispositivos".** Al pulsarlo (con confirmación antes de hacer nada), avisa en tiempo real a todos los móviles y al monitor que tengan la app abierta en ese momento, para que se actualicen solos en segundos — sin tener que esperar a la comprobación automática de cada 20 minutos ni decirle a cada uno que lo haga a mano.
  - Si algún dispositivo está en mitad de editar algo, no se le interrumpe: en vez de recargar de golpe, le sale el aviso de que hay una versión nueva, igual que ya pasaba con la comprobación automática.
  - Hace falta ejecutar una vez el script `sql/tiempo-real-actualizaciones.sql` en Supabase para que el aviso llegue al instante. Si no se ejecuta, no se rompe nada: los dispositivos se seguirán actualizando solos como hasta ahora, solo que tardando hasta 20 minutos en darse cuenta en vez de unos segundos.

---

## v107 — Resumen del día, con más presencia

### Cambiado
- **La ventana del resumen del día ocupa más pantalla y con letra más grande** (fecha, tiempo y eventos): antes tenía el tamaño de un modal normal; ahora destaca más al abrirse, en vez de verse como un aviso pequeño más.

---

## v106 — Resumen del día (07:30) y dos columnas en móvil

### Añadido
- **Resumen del día a las 07:30**, con el día de la semana, la fecha, el tiempo de Madrid (sin clave, vía Open-Meteo) y los eventos de hoy (la misma función de "Partidos y conciertos" que ya tenías, filtrada al día de hoy). Funciona distinto según el dispositivo, porque un móvil no puede "despertarse" solo:
  - **Monitor fijo de cocina** (pantalla que se queda abierta): a las 07:30 en punto se recarga ella sola (como pulsar "Actualizar"), vuelve exactamente a donde estaba (misma ficha o pestaña) y enseña el resumen. Si a esa hora estuviera dormida, lo detecta en menos de 10 minutos o nada más volver a mirarla.
  - **Cualquier móvil**: la primera vez que se abra la app ese día (sea la hora que sea, si ya ha pasado las 07:30), se enseña el resumen una sola vez.
  - No vuelve a salir dos veces el mismo día en el mismo dispositivo.

### Cambiado
- **Platos y Producciones en dos columnas en móvil** (antes una sola, de borde a borde). Las tarjetas se han reajustado (foto más baja, letra algo más pequeña) para que se lean bien a ese ancho.

---

## v105 — Admin solo con el candado en vertical

### Cambiado
- **El botón Admin de la cabecera ya no lleva la palabra "Admin" en móvil ni en tablet vertical** (hasta 900px de ancho), solo el icono del candado — dejando más aire a los demás botones de la cabecera. En escritorio (900px o más) sigue mostrando el texto, ahí no hace falta ahorrar sitio.

---

## v104 — Cabecera amontonada en móvil

### Corregido
- **Los botones de la cabecera (campana, actualizar, tema, admin) se amontonaban en móvil.** El contenedor de esos botones no tenía ni distribución en fila ni separación entre ellos; si no cabían todos en una línea, se apilaban unos pegados a otros al saltar de línea. Ahora tienen espacio fijo entre sí (en horizontal y en vertical si saltan de línea), y en pantallas muy estrechas (menos de 400px) el botón de Admin se queda solo con el candado, sin el texto, para que todo quepa mejor.

---

## Seguridad — pedidos solo admin (solo Supabase, sin cambios en la app)

No cambia ningún archivo de la app (por eso no lleva número de versión ni
hace falta volver a subir nada a GitHub); solo hay que ejecutar un script
en el Editor SQL de Supabase.

### Corregido
- **Auditoría de seguridad general.** Los scripts de seguridad de la v84
  (`cerrar-escritura.sql` y `seguridad.sql`) dejaban los pedidos en
  "solo admin puede marcarlos". El primer ajuste (`afinar-seguridad.sql`)
  lo abrió también a cocina a nivel de base de datos — pero la pestaña de
  Pedidos ya estaba oculta para cocina en la propia app (solo la ve el
  admin), así que ese permiso de más no se llegaba a usar nunca y era
  superficie de ataque innecesaria. Script final `sql/afinar-seguridad-2.sql`:
  cierra pedidos a solo admin, para que la base de datos coincida
  exactamente con lo que ya hace la app. Se puede ejecutar las veces que
  haga falta.

---

## v103 — Modo oscuro menos verde

### Corregido
- **El modo oscuro se veía demasiado verde**: el fondo, las tarjetas y el texto secundario llevaban un tinte verde que en claro apenas se notaba (por ser casi blanco) pero en oscuro se veía con fuerza. Ahora el fondo y las superficies son gris neutro, y el verde se queda solo donde debe llamar la atención: botones, iconos activos y etiquetas seleccionadas. El modo claro no se ha tocado.

---

## v102 — Mejor aprovechamiento del ancho en PC/tablet

Continuación del rediseño visual (v101): cómo se distribuyen las pantallas de trabajo en monitores anchos.

### Cambiado
- **Admin y Utilidades usan más ancho** en tablet/PC (antes se quedaban limitados al mismo ancho que la ficha de una receta, de sobra para leer un plato pero corto para paneles con listas y pestañas). Las fichas de receta/producción y los editores siguen en columna centrada: ahí sí interesa que no se estire, como al leer un documento.
- **Categoría y Etiquetas** del editor de recetas van ahora en la misma fila en vez de una debajo de otra, para que el formulario no se vea más largo de lo necesario. En el móvil se quedan apiladas igual que siempre.

### Sin cambios
No se ha tocado la navegación (sigue el menú inferior flotante; una barra lateral era opcional en el brief y el menú actual ya funciona bien) ni las pantallas de timer, radio o pedidos.

---

## v101 — Nueva identidad visual (verde)

Rediseño visual de toda la app: solo cambia la hoja de estilos (`css/styles.css`), ninguna función se ha tocado. Probado antes en una vista aparte sin tocar la app real.

### Cambiado
- **Paleta de color**: verde de marca (`#174C43`) en vez del turquesa anterior, a juego con el icono real de la app. Nueva paleta también en modo oscuro.
- **Esquinas más sobrias**: se reduce el uso de píldora y esquinas muy redondeadas (chips, botones, tarjetas, modales...) a un radio moderado, más propio de un software profesional.
- **Tipografía**: Nunito → Inter.
- Color de la barra del navegador (`theme-color`) actualizado a juego.

### Pendiente, si se quiere seguir en esta línea
No se ha tocado la distribución de pantallas (aprovechar mejor el ancho en escritorio, formularios a dos columnas, navegación lateral...) ni pantallas como el timer, la radio o pedidos — solo paleta, radios y tipografía en toda la app.

---

## v100 — Arreglo visual del filtro de etiquetas

### Corregido
- **La fila de etiquetas para filtrar (en Platos y Producción) se metía dentro de la rejilla de tarjetas en pantallas anchas** (tablet/PC), quedando como si fuera una tarjeta más y dejando un hueco vacío a su lado. Ahora ocupa siempre todo el ancho, por encima de las tarjetas, tal cual se ve en el móvil.

---

## v99 — Auditoría completa

Revisión de toda la app tras los cambios recientes (etiquetas, retirada de Navidad/Halloween, menú siempre visible, botón de actualizar). Sin cambios de diseño; solo dos fallos reales encontrados y corregidos.

### Corregido
- **Las etiquetas de un plato no se veían en ningún sitio** salvo volviendo a abrir "Editar": ya se ven en la ficha del plato, en su tarjeta de la lista, y el buscador también encuentra por etiqueta (antes solo buscaba por nombre y categoría).
- **El icono resaltado del menú de abajo se quedaba mal** al entrar a un plato o producción desde una pestaña distinta a la suya (por ejemplo, buscando un plato estando en Utilidades o en el Timer): se quedaba marcado el icono de donde venías. Ahora siempre marca el que corresponde a lo que se está viendo. Este fallo venía de cuando se hizo el menú siempre visible; antes no se notaba porque el menú estaba oculto dentro de un detalle.

### Comprobado, sin cambios necesarios
Sintaxis de los 4 archivos JS, funciones y botones sin referencias rotas, restos de las dos retiradas (Navidad/Halloween y categorías de producción) — ninguno encontrado —, y revisión visual completa de todas las pantallas principales en claro/cocina y oscuro/admin.

---

## v98 — Sistema de etiquetas (sustituye a las categorías de producción)

### Añadido
- **Etiquetas**: las creas tú desde **Admin → Etiquetas** (antes era "Producción"), y tanto un plato como una producción pueden llevar varias a la vez.
- Se asignan desde el propio editor de cada plato o producción, tocando las que quieras (como la selección de alérgenos).
- Aparecen en las tarjetas de las listas, en el detalle, en el buscador y en la exportación a PDF.
- **Filtro por etiqueta** en las listas de Platos y Producción: tócala para ver solo lo que la lleva, tócala otra vez para quitar el filtro.
- Borrar una etiqueta avisa de a cuántos platos y producciones afecta, y se la quita a todos a la vez.

### Quitado
- **Las categorías de producción han desaparecido**: ya no hay un único valor por producción, sino varias etiquetas. Los platos mantienen su categoría de siempre (Carnes, Ensaladas...), sin cambios ahí.

### Nota sobre la base de datos
Al ejecutar `etiquetas.sql`, tus categorías de producción actuales se convierten automáticamente en etiquetas con el mismo nombre, y cada producción que tuviera puesta una categoría se queda con esa etiqueta ya asignada — no se pierde la organización que ya tenías. La tabla antigua de categorías se deja tal cual, sin usar.

---

## v97 — Quitados los modos Navidad y Halloween

### Quitado
- **Los modos Navidad y Halloween, por completo**: los dos interruptores de Admin, la nevada, los murciélagos, los fantasmas, las telarañas, las calabazas, el gorro navideño, los copos de nieve, la ilustración de la cabecera y el cambio de color de la barra de arriba. También las dos columnas de `app_settings` que ya no se usan (`christmas_mode` y `halloween_mode`): puedes borrarlas a mano desde Supabase si quieres, pero no hace falta, no molestan si se quedan ahí sin usarse.
- La **biblioteca de melodías del timer y la alarma se queda exactamente igual que estaba**: no dependía de estos modos (lo separamos en una versión anterior) y no se ha tocado nada de eso.

---

## v96 — Modo Halloween a fondo

### Cambiado
- **Colores de verdad.** El degradado de la cabecera era un pastel muy discreto (casi no se notaba); ahora son naranjas cálidos, cohesionados entre sí, tanto en claro como en oscuro.
- **La cabecera crece un poco** para dejar sitio a una escena nueva en su borde de abajo: luna, un árbol pelado, un par de murciélagos y **tres calabazas** con cara, en vez de la única calabaza suelta de antes.
- **Murciélagos más grandes y más numerosos** (el doble, aproximadamente), volando por toda la pantalla.
- **Dos telarañas más**, en las esquinas de abajo, además de las dos que ya había arriba.

### Añadido
- **Fantasmas sueltos**: aparecen de cuando en cuando en un sitio al azar de la pantalla, flotan un momento y se desvanecen solos, en vez de estar siempre ahí.

---

## v95

### Cambiado
- **El menú de abajo (Platos, Producción, Utilidades, Timer, Radio) ya no se oculta al abrir un plato o una producción.** Se queda visible también dentro del detalle, para poder saltar directamente a otra pestaña sin tener que pulsar antes "Volver". El icono resaltado sigue mostrando la sección en la que estás (Platos o Producción), y "Volver" sigue funcionando igual para ir a la lista general. El editor (al pulsar "Editar") sigue ocultándolo, para evitar perder cambios sin guardar sin querer.

### Corregido
- De paso, un fallo que había quedado de la versión anterior: al volver a un plato o producción tras pasar por otra pestaña, el icono resaltado del menú se quedaba en el de esa otra pestaña en vez de pasar al que corresponde. No se notaba porque el menú estaba oculto en el detalle; ahora que se ve, ya marca el icono correcto.

---

## v94

### Añadido
- **Botón "Actualizar"** en la cabecera (icono ↻): recarga la app forzando que se descargue todo de nuevo, sin tener que cerrarla.
- **Aviso automático de versión nueva**: la app comprueba cada 20 minutos, y también cada vez que vuelves a ella, si hay una versión distinta publicada. Si la hay, aparece un mensaje con su propio botón para actualizar, sin que haga falta acordarse de nada.

### Corregido
- **Si tenías abierto un plato o una producción y cambiabas a Radio** (por ejemplo para cambiar de emisora o el volumen), al volver a Platos o Producción la app mostraba la lista general en vez de seguir en el mismo sitio. Ahora el detalle se queda ahí, pase lo que pase por Radio, Timer o cualquier otra pestaña de por medio; solo se olvida al pulsar "Volver" (eso sí cuenta como pedir la vista general).
- De paso, encontrado al añadir el botón de actualizar: en un móvil estrecho, con avisos de comentarios pendientes y de próximos eventos a la vez, el botón Admin de la cabecera podía quedar parcialmente fuera de la pantalla. Ahora esos botones pasan a una segunda línea si hace falta, en vez de salirse.

---

## v93

### Cambiado
- **La hora de la alarma ya siempre se ve en formato 24 horas**, sin depender de si el teléfono está puesto en AM/PM. Antes se usaba el selector de hora del propio sistema, que sigue el idioma/región del teléfono y no se puede controlar desde la web; ahora es un selector propio (horas y minutos), con una etiqueta "24 h" para que quede claro. Se escribe igual: dos cifras de hora y salta solo a los minutos.

---

## v92 — Revisión de usabilidad (continuación)

### Corregido
- El cuadro de **"Importar eventos" (CSV) seguía mencionando a Gemini** por su nombre, de cuando había un robot automático que ya quitaste. Ahora el texto no asume ninguna herramienta en concreto: solo explica el formato (fecha;hora;titulo;categoria;nota), venga de donde venga.
- En **Pesos de ración y Salmueras**, el botón para avisar de un error se leía solo "Error", como si algo estuviera roto en ese momento, en vez de invitar a avisar de algo. Ahora dice "Avisar".

---

## v91 — Revisión de usabilidad

### Corregido
- **El desplegable de melodía del timer cortaba el texto** en móviles estrechos (se veía "Tono clási" en vez de "Tono clásico"). Ahora aprovecha todo el espacio libre de esa fila y, si el nombre es muy largo, corta con "…" en vez de a lo bruto.
- **El interruptor "Modo Navidad" seguía diciendo "y timer con villancico"**, un texto que quedó desfasado al separar la melodía de los modos festivos en la versión anterior.
- **La fila de pestañas de Admin no avisaba de que se podía deslizar.** Con 6 pestañas ya no caben todas en un móvil estrecho (la de Melodía quedaba fuera de la vista, sin pista de que existía). Ahora el borde derecho se difumina para indicar que hay más hacia ese lado.

---

## v90 — Biblioteca de melodías

### Cambiado
- **Se acabó la melodía atada al Modo Navidad y al Modo Halloween.** Ahora, en el propio panel del timer/alarma, arriba a la derecha, hay un desplegable para elegir qué melodía suena. De serie hay 3: Tono clásico, Villancico (Jingle Bells) y Dies Irae, disponibles todo el año, sin depender de ningún modo.
- **Admin → Melodía es ahora una biblioteca**, no una sola melodía: se pueden subir varias (archivos MIDI ya recortados, igual que antes), cada una con su nombre. Se marca con ⭐ cuál es la predeterminada; los timers nuevos empiezan con esa, pero se puede elegir otra distinta cada vez. Se puede escuchar cada una y borrar las que ya no se quieran.
- Si dos timers con melodías distintas suenan a la vez, manda el más antiguo; al pararlo, pasa a sonar el del siguiente con su propia melodía (no se mezclan dos sonando a la vez).
- Si ya tenías guardada la melodía de Halloween de antes, **se traslada sola** a la lista nueva la primera vez que se ejecuta el SQL, quedando como predeterminada; no hace falta volver a subirla.

### Corregido (encontrado al construir esto)
- Al arrancar la app, si `js/timer.js` tardaba un pelín más en cargar que `js/app.js`, el desplegable de melodías podía quedarse vacío para siempre. Ahora arranca ya con las 3 de serie, y si la app tarda en avisar de cuál es la predeterminada, se reintenta solo.

---

## v89 — Auditoría tras la pantalla de acceso

### Corregido
- Si se perdía la sesión estando en el detalle de un plato o producción y habías bajado la página, la flecha "Volver" flotante se quedaba flotando por encima de la pantalla de acceso. Ahora se oculta al perder la sesión y reaparece sola si sigues bajado en ese mismo sitio al volver a entrar.

### Comprobado sin fallos
- Los 4 scripts de seguridad (`cerrar-escritura`, `cerrar-fotos`, `seguridad`, `melodia-timer`), aplicados en el orden real, dos veces cada uno: 65 comprobaciones sobre quién puede leer y escribir cada cosa.
- La pantalla de acceso junto con el modo Navidad, el modo Halloween, la radio, el timer y la flecha flotante a la vez, incluida la pérdida de sesión en mitad de cada uno.
- Que una sesión de cocina (no admin) no pueda entrar en Admin por ningún camino, ni ver los botones de añadir/editar.
- Las 20 pantallas de la app, en claro y oscuro, con sesión de cocina y de admin: sin desbordes ni errores.
- El lector de MIDI incrustado en la herramienta aparte `recortar-midi.html` sigue siendo idéntico al de la app.

---

## v88

### Corregido
- **La melodía MIDI del timer podía quedarse en silencio total** en un timer con una duración normal (probado con uno de 20 segundos), aunque "Escuchar la guardada" en Admin sonara bien. La causa: se preparaba con el mismo sistema "por adelantado" que usan las melodías fijas (pensado para sonar exactamente a la hora, incluso con la pestaña dormida), pero ese sistema depende de tener el archivo listo con minutos de margen. Para un archivo que puede cambiar en cualquier momento, eso podía dejarla sin programar a tiempo. Ahora la melodía MIDI se toca en el momento, con el mismo método que ya usa "Escuchar" (probado y fiable), en vez de prepararse por adelantado. Las demás melodías (tono normal, Jingle Bells, Dies Irae) no cambian: siguen sonando exactas incluso con la pantalla apagada.

---

## v87

### Corregido
- **La melodía de Halloween no llegaba a los dispositivos que ya estaban abiertos.** Si se guardaba o cambiaba desde otro móvil, un monitor que llevaba un rato abierto seguía sonando con la melodía anterior hasta que alguien recargaba la página. El aviso de "Modo Halloween activado o no" sí se actualizaba solo, pero la melodía en sí no. Ahora se comprueba junto con lo demás, sin recargar nada.

---

## v86

### Cambiado
- **La melodía de Halloween se prepara fuera de la app.** El recorte ya no se hace dentro de la app de cocina: se usa la herramienta aparte `recortar-midi.html` (no forma parte de la app, no usa internet y no lleva ninguna canción), que descarga el trozo como un `.mid` nuevo. En Admin → Melodía solo se sube ese archivo ya recortado, se escucha y se guarda. La app queda más sencilla: sin lista de pistas ni deslizadores.
- Si el archivo dura más de 20 segundos o solo tiene percusión, se rechaza con un aviso claro que remite a la herramienta.

### Añadido
- **Melodía propia para el timer en Halloween a partir de un MIDI del admin** (nueva pestaña **Melodía** en Admin). Con el Modo Halloween activado, el timer suena con ese trozo; si no hay nada guardado o no se puede cargar, suena el Dies Irae de siempre. Con el Modo Navidad a la vez sigue mandando Jingle Bells.
- El archivo se guarda en un almacén **privado** de Supabase (`timer-sounds`, sin enlace público: solo lo lee quien haya iniciado sesión y solo lo cambia el admin). Se crea con `sql/melodia-timer.sql`.
- Lector de archivos MIDI propio (`js/midi.js`), sin librerías externas. Suena con el mismo sintetizador sencillo de las otras melodías: sin instrumentos reales ni batería; los graves se suben de octava para que se oigan en el móvil, y se limita a 6 notas a la vez y 200 por vuelta.

---

## v84

### Añadido
- **Pantalla de acceso para el equipo de cocina.** Al abrir la app sin sesión se pide una contraseña común y no se carga ningún dato hasta entrar. La sesión queda guardada en ese dispositivo, así que en el monitor fijo se escribe una sola vez. Cuenta compartida: `cocina@rubencechef.app` (se crea en Supabase → Authentication → Users).
- **El admin puede entrar de dos formas**: con el botón Admin de arriba (como siempre) o escribiendo su contraseña directamente en la pantalla de acceso. Al cerrar la sesión de admin la app vuelve sola a la sesión de cocina, sin pedir la contraseña otra vez.
- Si la sesión se pierde mientras se usa la app (contraseña cambiada, cuenta borrada, sesión revocada), vuelve a aparecer la pantalla de acceso y no se queda ningún dato a la vista detrás.
- **"Avisos vistos" con una función de la base de datos** (`mark_events_seen`): el personal ya no necesita permiso para editar la tabla de avisos. Si la función aún no existe, se usa el método anterior, así no se rompe durante la transición.
- Carpeta `sql/` con los scripts de seguridad y sus salvavidas.

### Corregido
- Una sesión iniciada ya no se toma automáticamente por administrador: ahora solo lo es la de la cuenta de admin.
- El refresco en segundo plano ya no borra los datos de pantalla si la base de datos deniega los permisos (devuelve listas vacías sin error), y pide la contraseña si no hay sesión.
- Un error de permisos con la sesión de cocina avisa, pero ya no cierra su sesión.

---

## v82

### Cambiado
- **Los modos Navidad y Halloween se notan mucho más:**
  - **Franja de color en la cabecera**: se ve nada más abrir la app, sin tocar los colores de los botones ni del resto de la interfaz (helado-verdoso en Navidad, naranja-lila en Halloween; con los dos modos a la vez, una mezcla de ambos). Se adapta también al modo oscuro.
  - **Iconos de cabecera más grandes** (el gorro y la calabaza crecen) **y ahora hay varios**, no uno solo: en Navidad, un par de copos de nieve sueltos junto al gorro; en Halloween, un par de murciélagos sueltos junto a la calabaza.
  - **El título de la pestaña del navegador** lleva ahora 🎄 y/o 🎃 delante de "RubenceChef" mientras esos modos estén activos, así se nota el modo aunque tengas otra pestaña delante. Sigue combinándose bien con el aviso "⏰ ¡Tiempo!" cuando suena un timer.

---

## v81

### Añadido
- **Melodía de Halloween para el timer**: con el Modo Halloween activado, suena el inicio del "Dies Irae" (canto gregoriano medieval, de dominio público), la frase que el cine lleva un siglo usando como "la melodía del mal". Es más grave y más lenta que las demás. Si tienes los dos modos activados a la vez, suena la de Navidad.

---

## v80

### Cambiado
- **Más murciélagos** en el Modo Halloween (antes 3-6, ahora 7-14 según el ancho de pantalla), repartidos por más altura y ahora también sobre las recetas, no solo por la zona de arriba.
- **Telarañas de las esquinas mucho más visibles**: más grandes, con trazo más grueso y más oscuras, tanto en claro como en oscuro.

---

## v79

### Añadido
- **Modo Halloween**, con su propio interruptor en Admin junto al de Navidad (🎃 Modo Halloween). Se guarda en Supabase, así que se activa o desactiva en todos los dispositivos a la vez. Se puede tener activado junto al modo Navidad si se quiere. Mientras está activo:
  - Una calabaza junto al nombre RubenceChef, en la cabecera.
  - Telarañas discretas y muy tenues en las dos esquinas superiores, por encima de la barra de arriba.
  - Un par de calaveras pequeñas y apagadas, casi invisibles, en las esquinas inferiores.
  - Unos pocos murciélagos volando despacio de un lado a otro de la pantalla, con las alas aleteando. No se pueden tocar ni molestan al usar la app.

---

## v78

### Cambiado
- **Los copos de nieve ahora tienen forma de copo de verdad** (seis puntas con sus ramitas), en vez de puntos redondos, y giran despacio al caer.

---

## v77

### Corregido
- **La nieve no se movía en algunos PC (p. ej. Edge en Windows)**: si Windows tiene desactivados los efectos de animación, el navegador pide "reducir movimiento" y la nevada se quedaba quieta. Ahora en ese caso sigue cayendo, con menos copos y más despacio.

---

## v76

### Añadido
- **Modo Navidad**, con un interruptor en Admin (debajo de los contadores). Se guarda en Supabase, así que se activa o desactiva en todos los dispositivos a la vez. Mientras está activo:
  - Nevada discreta en pantalla: pocos copos, pequeños y lentos, que no se pueden tocar ni tapan botones. Se para con la app en segundo plano y casi desaparece si el móvil tiene activado "reducir movimiento".
  - El nombre RubenceChef se ve más grande y con un gorro de Papá Noel.
  - El timer suena con el estribillo de "Jingle Bells" (dominio público).

### Corregido
- En móviles estrechos (375 px o menos), con la sesión de admin iniciada y avisos activos, el botón Admin de la cabecera se salía por la derecha. Ahora en pantallas pequeñas se queda solo con el icono.

---

## v75 — Cuarta auditoría

### Corregido
- **Desplazamiento de las páginas**: una regla de estilo hacía que la página se desplazara dentro del `<body>` en vez de en la ventana. Por eso la app no podía controlar la posición: al abrir un plato o una producción desde abajo de la lista, el detalle se abría a media página (o al final) en vez de arriba, y al volver atrás con el botón del móvil perdías el punto de la lista donde estabas. Ahora el detalle siempre se abre arriba y al volver recuperas tu posición en la lista.
- De paso, con el desplazamiento en la ventana el navegador del móvil puede volver a esconder la barra de direcciones al bajar (más espacio útil).

---

## v74

### Añadido
- **Flecha "Volver" siempre a mano** en el detalle de un plato o de una producción: al bajar por la página, cuando la flecha de arriba deja de verse, aparece una pequeña flecha redonda bajo la barra superior que hace lo mismo. Al volver arriba desaparece. El resto de la página no cambia.

---

## v73

### Añadido
- **Control de volumen propio de la radio**, en la pestaña Radio, debajo de los botones. Sube o baja solo el sonido de la radio dentro de la app: no toca el volumen general del móvil ni el de otras aplicaciones (técnicamente no podría aunque quisiera; el navegador solo deja controlar el volumen de su propio sonido, nunca el del sistema). El icono cambia según el nivel y se puede tocar para silenciar y volver a poner el volumen de antes. Se recuerda entre sesiones.

---

## v72

### Cambiado
- **El Timer se comporta como una pestaña más**: su panel se abre por encima de la página pero ya no tapa el menú inferior, que sigue visible y se puede tocar. El icono Timer queda marcado mientras está abierto. Tocar otra pestaña cierra el panel y te lleva a ella (salvo si está sonando: entonces sigue a la vista hasta pulsar Detener). El botón atrás lo cierra como antes.

---

## v71

### Añadido
- **Recetario completo en PDF** (Admin → Fotos → "Recetario en PDF"): portada, índice con número de página y cada plato y producción en su propia página con foto, categoría, raciones, alérgenos, ingredientes con cantidades, producciones vinculadas, elaboración y montaje. Las fotos se reducen al vuelo para que el archivo no pese demasiado. Al terminar, el botón "Guardar / compartir" lo descarga o lo manda por WhatsApp, correo, Drive…

### Mejorado
- Orden natural en las listas: "Plato 2" va antes que "Plato 10" (antes salía detrás).

---

## v70

### Cambiado
- **La Radio es una pestaña más**, como Platos o Producción: al tocarla ya no sube una ventana, sino que se abre como las demás, con el menú inferior siempre visible para cambiar rápido de pestaña. Arriba el reproductor (vinilo, emisora y controles) y debajo la lista, que se desplaza como cualquier página.
- **Burbuja**: si sales de la pestaña Radio mientras suena, la burbuja aparece en las demás pestañas con sus controles; al tocarla vuelves a la Radio. En la propia pestaña Radio no aparece.
- El botón atrás funciona con la Radio igual que con el resto de pestañas.

---

## v69 — Tercera auditoría

### Corregido
- **Pedidos**: un artículo con apóstrofo en el nombre ("Aceite d'oliva") no se podía marcar, renombrar, mover de grupo ni borrar (el botón no hacía nada).
- **Recetas y producciones** guardaban las filas vacías del editor (ingrediente sin nombre, paso sin texto), que luego salían como huecos. Ahora se descartan al guardar.
- **Diálogos de confirmación**: un nombre con "<" o "&" (p. ej. "M&M") se mostraba roto. Ahora se muestra tal cual.
- **Pesos y salmueras**: lo que añadías se quedaba al final de la lista; ahora se mantienen en orden alfabético.
- **Días de antelación** (Avisos): se podía escribir 50 y se guardaba 30 sin que se viera; ahora la casilla muestra el valor real y confirma el guardado.
- **Modo oscuro**: al abrir la app se veía un destello blanco antes de ponerse oscura.

### Mejorado
- **Importar CSV**: acepta campos entre comillas, fechas DD/MM/AAAA y categorías escritas de otra forma ("Fútbol", "CONCIERTO", "partido"); descarta y avisa de las filas con fecha ya pasada.
- **Pedidos**: añadir un artículo que ya está en la lista avisa en vez de duplicarlo en silencio.
- **Botones de editar/borrar más grandes** (de ~26 a 38 px) y más separados, para tocarlos bien con las manos mojadas o con guantes.

---

## v68 — Segunda auditoría

### Corregido
- **Renombrar una categoría de producción** solo cambiaba el nombre en pantalla: las producciones seguían guardadas con el nombre antiguo y al recargar quedaban en una categoría que ya no existía. Ahora se guarda también en ellas.
- **Borrar una producción** dejaba sus vínculos con platos: la tarjeta del plato seguía diciendo "1 producción" y al volver a vincular fallaba el guardado. Ahora se borran también los vínculos (y lo mismo al borrar un plato).
- **Borrar una categoría** que usan producciones ahora avisa de cuántas se quedarán sin categoría.
- **Avisos (Admin)**: "hoy" se calculaba en hora UTC; entre las 00:00 y las 02:00 aparecían como activos los eventos del día anterior.
- **Modo oscuro**: los números rojos (comentarios, pestañas) tenían texto blanco sobre rosa claro y casi no se leían.
- **Conversión**: el cuarto tipo de conversión quedaba cortado a la derecha en móviles estrechos; ahora los tipos bajan de línea.
- El cierre automático de un comentario enviado podía cerrar otro comentario abierto justo después.

### Mejorado
- **Cantidades con coma decimal** ("1,8 kg" en vez de "1.8 kg"), como se escriben en España.
- **Platos sin foto**: en la lista el hueco vacío pasa de 200 a 96 px (caben más platos en pantalla) y en el detalle ya no se muestra.
- **Ventana de eventos** sin eventos: muestra "No hay días con más trabajo previstos" en vez de quedarse en blanco.
- **Comentario vacío**: avisa en vez de no hacer nada.
- **El número rojo de comentarios de arriba** solo lo ve el admin (al resto no le servía de nada).
- **Pedidos**: el botón "Enviar pedido" se ve apagado mientras no hay nada marcado.

---

## v67

### Añadido
- **Probar una emisora antes de guardarla**, en Admin → Radio: botón "Probar" debajo del enlace que la reproduce ahí mismo, con su propio reproductor (no interfiere si ya está sonando la radio real, ni si está abierta). Dice "Suena aquí ✓" o "No se pudo reproducir aquí" en unos segundos, antes de que la des de alta. Si el enlace es http://, la prueba usa la versión https:// (la que se guardaría). Si pones un enlace .pls/.m3u avisa de que es una lista, no un flujo directo.

---

## v66 (revisión)

### Añadido
- La pantalla de error de carga ahora dice si es un fallo de conexión o de la propia app, y muestra el detalle del error.
- Aviso si `index.html` y `js/app.js` son de versiones distintas (p. ej. se subió uno a GitHub y el otro no): con esa mezcla la app mostraba "Error al conectar con la base de datos" aunque la base de datos estuviera bien.

---

## v66

### Cambiado
- **Panel de administración propio**: el botón "Admin" de arriba ya no cierra la sesión. Sin sesión pide la contraseña y, al entrar, abre el panel; con sesión lo abre directamente (el botón se ve resaltado).
- **Organizado por pestañas**: Comentarios · Avisos · Producción · Radio · Fotos, cada una con lo suyo en vez de todo mezclado en una página. Las pestañas muestran en rojo lo pendiente (comentarios, avisos por aprobar, fotos sin optimizar). Los contadores de recetas, producciones y pendientes quedan arriba, visibles en todas.
- **Botón "Cerrar sesión" dentro del panel** (pide confirmación y vuelve a Platos).
- Utilidades pierde la pestaña Admin (Pesos · Conversión · Pedidos). El globo rojo de comentarios pendientes pasa al número rojo de arriba, que al tocarlo abre el panel en Comentarios.
- Si la sesión caduca, se vuelve a pedir la contraseña sin sacarte de lo que estabas haciendo.

---

## v65

### Cambiado
- **Radio: solo las emisoras españolas de serie** (LOS40, LOS40 Classic, LOS40 Urban, LOS40 Dance, KISS FM, Cadena Dial, Cadena 100, Rock FM, Radiolé). Se quitan las de Radio France y Radio Paradise.
- **Sin etiquetas de estilo** arriba de la lista: quedan las secciones Favoritas, España y Otras emisoras.

### Añadido
- **Al añadir o editar una emisora en Admin se puede poner su estilo y un comentario breve**, que se ven debajo del nombre como en las españolas ("Jazz · Jazz clásico y swing"). Necesita las columnas `style` y `comment` en la tabla `radio_stations`; sin ellas la emisora se guarda igual, sin esos datos, y Admin avisa.

---

## v64

### Cambiado
- **Emisoras de SomaFM quitadas**: SomaFM bloquea la reproducción dentro de otras webs (por eso sonaban al pegar el enlace en el navegador pero no en la app).
- **Nuevas emisoras que sí permiten escucharse desde otras apps**, agrupadas por estilo:
  - Radio France (radio pública francesa, sin anuncios): FIP, FIP Nouveautés, FIP Pop, FIP Sacré français, FIP Rock, FIP Metal, FIP Electro, FIP Hip-Hop, FIP Groove, FIP Jazz, FIP Monde, FIP Reggae, France Musique Piano Zen, La Baroque y Classique Love.
  - Radio Paradise (sin anuncios): Main Mix, Rock y Mellow.
- Estilos: España, Variada, Pop, Rock / Metal, Electrónica / Hip-hop, Soul / Funk, Jazz, Mundo / Reggae, Tranquila y Clásica.
- Si tenías marcadas como favoritas emisoras de SomaFM, desaparecen de Favoritas.

---

## v63

### Cambiado
- **Radio renovada**: la ventana ocupa el 95 % de la pantalla. Arriba, el reproductor en una tarjeta (vinilo, emisora con su descripción y "En directo", y los controles), con el texto bien separado de los botones. Debajo, la lista de emisoras.
- **Nuevas emisoras de serie (37)**: las 9 españolas (LOS40, LOS40 Classic, LOS40 Urban, LOS40 Dance, KISS FM, Cadena Dial, Cadena 100, Rock FM, Radiolé) y 28 canales de SomaFM agrupados por estilo. Se quitan las anteriores. Cadena 100 y Rock FM venían con http:// y van con https:// (http no suena en la app).
- **Filtros por estilo** (chips deslizables: Todas, Favoritas, España, Ambient, House / Dance, Rock / Metal…) y la lista separada en secciones con su número de emisoras.
- **Controles nuevos**: botón grande de reproducir/pausa y dos botones redondos a los lados (favorita y parar), a juego con la app.
- La emisora que suena se marca con unas barras de ecualizador animadas.
- En horizontal ancho (monitor, tablet), reproductor a la izquierda y lista a la derecha; en móviles bajos, el vinilo se reduce para dejar sitio a la lista.

### Añadido
- **Favoritas**: estrella en cada emisora (y en el reproductor para la que suena). Las favoritas se marcan con estrella amarilla y salen al principio de la lista. Se guardan en este dispositivo.
- En Admin, las emisoras de serie muestran su estilo.

---

## v62

### Añadido
- **Fotos de platos reducidas en el móvil antes de subirlas**: una foto de cámara de 4-8 MB se queda en unos 400 KB (1600 px, JPEG), respetando la orientación de la cámara. Si no se puede reducir, se sube la original para no bloquear.
- **Miniaturas para la lista de platos** (~480 px, unos 15-50 KB): las tarjetas cargan mucho más rápido. Necesita la columna `photo_thumb` en la tabla `recipes`; sin ella la app funciona igual, solo que sin miniaturas.
- **Admin → "Optimizar fotos"**: reduce de una vez las fotos subidas antes de esta versión, crea sus miniaturas y borra las originales pesadas.
- **Limpieza de fotos**: al cambiar la foto de un plato, al borrarlo o al salir del editor sin guardar, se borran del almacenamiento las fotos que ya no usa ninguna receta (nunca una que siga en uso).
- **La radio se pausa sola cuando suena un timer o alarma** ("En pausa · está sonando una alarma") y se reanuda al pulsar Detener, volviendo al directo. Si la radio ya estaba en pausa o parada, no se toca.

---

## v61 — Auditoría

### Corregido
- **Botón atrás**: con la Radio abierta la escondía sin dejar la burbuja (seguía sonando sin controles); ahora la minimiza a burbuja. Con el timer sonando lo cerraba sin pulsar Detener; ahora no se puede. Tras cerrar ventanas con la X o ver una foto ampliada hacía falta pulsar atrás varias veces; ahora basta una. La foto ampliada se cerraba mal con atrás.
- **Pedidos**: si fallaba el guardado (sin cobertura), el código daba error, no avisaba y el artículo se quedaba marcado como si se hubiera guardado. Ahora avisa y deshace el cambio. "Reiniciar lista" comprueba que de verdad se guardó.
- **Sin conexión al abrir la app** se veía "Aún no hay platos creados", como si se hubiera borrado todo. Ahora sale el aviso de error con botón Reintentar.
- **Foto de receta**: si la subida fallaba, decía "Foto subida ✓" y guardaba un enlace roto.
- **Vincular producciones / platos**: los errores se ignoraban y parecía guardado. Ahora se comprueba, y el orden de guardado ya no puede borrar vínculos existentes si algo falla a mitad.
- **Radio**: "En pausa" falso al cambiar de emisora; arrastrar la burbuja agarrándola por un botón pausaba o paraba la radio; tras una pausa larga sonaba audio atrasado (ahora reconecta al directo); la burbuja podía saltar mientras se arrastraba; la burbuja tapaba los diálogos (confirmar, pesos…). Nombres de emisora escapados. Enlaces http:// de emisoras nuevas se pasan a https:// solos, y se rechazan las listas .pls/.m3u.
- **Timer**: un timer guardado con el antiguo "Tono 2" no sonaba (error en la melodía).
- **Globo rojo de comentarios** aparecía debajo de "Utilidades" en vez de en la esquina del icono.
- **Duplicados de conciertos**: el robot diario de GitHub no reconocía el cambio WiZink → Movistar Arena, no quitaba repetidos dentro de la misma respuesta, y una hora "null" o "21:00h" hacía fallar el guardado de todos los eventos del día. Sus instrucciones ahora usan "Movistar Arena". La importación de CSV también valida la hora y ya no distingue la categoría al buscar duplicados.
- **Buscador**: ahora encuentra sin tildes ("cesar" → "César") y escapa el texto escrito.
- Texto de platos, producciones, pesos y salmueras escapado en editores y listas (un "<" en una descripción podía romper el editor).

### Añadido
- **Refresco de datos en segundo plano** cada 15 min y al volver a la app: sustituye a la recarga automática que se quitó en v56 (desde entonces los datos, p. ej. los pedidos compartidos, no se actualizaban nunca). No recarga la página, así que no corta la radio ni los timers, y no actúa si estás editando o escribiendo.
- Iconos de la app que faltaban (`icon.png`, `icon-192.png`); `icon-maskable.png` reducido de 1 MB a 180 KB.

### Otros
- La carga inicial pide las tablas opcionales a la vez en vez de una tras otra (la primera pantalla aparece antes).
- README sin la contraseña de admin que estaba publicada.

---

## v60

### Corregido
- **El detector de duplicados de partidos y conciertos ya reconoce los recintos que han cambiado de nombre por patrocinio.** Antes, "Leiva en WiZink" y "Leiva en Movistar Arena" se colaban como dos avisos distintos porque el nombre del recinto va dentro del propio título. Ahora, antes de comparar, sustituye los nombres antiguos (WiZink Center, Barclaycard Center, Palacio de los Deportes) por el actual (Movistar Arena), así que un CSV nuevo con el nombre antiguo ya no duplica un aviso que use el nuevo, y viceversa. Si algún otro recinto cambia de nombre en el futuro, se añade a esa misma lista.

---

## v59

### Corregido
- **La burbuja ya no puede quedar fuera de la pantalla** (y por tanto "desaparecer"). Pasaba sobre todo al girar el móvil o cambiar de tamaño de pantalla: la posición guardada podía quedar fuera del nuevo tamaño. Ahora se reajusta sola siempre que haga falta, y si guardaba una posición corrupta, ya no rompe nada.

### Cambiado
- **Burbuja más grande** y con más espacio entre el vinilo, el nombre y los botones, para que no se vea tan apretada.

---

## v58

### Cambiado
- **Emisoras renovadas**: se sustituyeron las 9 emisoras de serie por LOS40, LOS40 Classic, LOS40 Dance, Europa FM, Cadena Dial, Cadena 100, Rock FM, Radiolé y Radio 3, cada una con su descripción (acortada cuando era muy larga). De los enlaces que llegaban por `http://`, se pasó a `https://` en Cadena Dial, Cadena 100, Rock FM y LOS40 Dance: es el mismo servidor y la misma emisora, pero `http://` no suena en una app servida por `https://` como esta (GitHub Pages).
- La ventana de Radio pasa del 60 % al **80 % de la pantalla**.

### Añadido
- **Controles de reproducción bajo el vinilo**: botón de pausa/reproducir y de parar. Pausar detiene el sonido sin desconectar de la emisora (reanuda al momento); Parar corta la conexión del todo.
- **Burbuja más completa**: ahora muestra el nombre de la emisora y tiene sus propios botones de pausa/reproducir y parar, sin dejar de ser pequeña.

---

## v57

### Cambiado
- La ventana de Radio ya no pasa del **60 % de la pantalla** (antes llegaba a más).
- **Se adapta a monitor apaisado o móvil vertical**: en horizontal ancho (monitor, tablet apaisado) el vinilo y la lista de emisoras se ponen en columnas, uno al lado del otro; en vertical (móvil) siguen apilados como antes.
- **Aguja del vinilo corregida**: ahora sí baja y se apoya sobre el disco al reproducir, y se levanta y se aparta claramente cuando no suena nada.

---

## v56

### Añadido
- **Reproductor de radio con vinilo**: la Radio ahora se abre como ventana emergente (como el Timer) con un vinilo que gira y una aguja que baja al reproducir. Se muestra el nombre de la emisora y "En directo" (el nombre de canción/grupo no lo dan casi ninguna emisora al navegador, así que de momento no se intenta).
- **Minimizar a burbuja**: botón para minimizar la ventana a una burbuja con el vinilo en miniatura, que se puede arrastrar por toda la pantalla y se ve en cualquier pestaña de la app mientras suena. Un toque la vuelve a abrir; la X de la burbuja para la radio. Al cambiar de pestaña (Platos, Producción, Utilidades, Timer) la ventana se minimiza sola para dejar ver la burbuja.
- **Admin puede borrar también las emisoras de serie** (las que puse yo), no solo las suyas. Quedan ocultas pero se pueden volver a añadir a mano si se cambia de opinión. Nueva tabla en Supabase: `radio_hidden_builtin`.

### Quitado
- **Recarga automática cada 15 min**: cortaba la radio en marcha, así que se ha eliminado. Los datos se refrescan al reabrir la app.

---

## v55

### Añadido
- **LOS40 Urban** en la lista de emisoras de Radio.
- **Admin ahora puede añadir sus propias emisoras**: en Utilidades → Admin, nueva sección "Emisoras de radio" con nombre + enlace directo (.mp3, .aac o .m3u8 — el tipo se detecta solo). Se pueden editar y eliminar. Se guardan en Supabase (tabla `radio_stations`, nueva) y aparecen en la pestaña Radio junto a las de serie.

---

## v54

### Añadido
- **Nueva pestaña "Radio"** en el menú inferior, a la derecha de Timer. Lista de 10 emisoras españolas populares (Cadena SER, LOS40, COPE, Onda Cero, RNE, Cadena Dial, Kiss FM, Cadena 100, Rock FM, Radio Marca) con reproducción por streaming: toca una para escucharla, tócala de nuevo para pararla. Solo suena una a la vez, con una barra inferior para pararla desde cualquier pestaña. Si una emisora no conecta, lo avisa y deja reintentar o elegir otra sin romper nada.
- Las URLs de las emisoras son las oficiales de cada cadena, tomadas de un directorio de streaming español de código abierto mantenido activamente (TDTChannels). Algunas emiten en formato HLS (Onda Cero, RNE, Cadena 100, Rock FM) y para esas se usa la librería hls.js desde cdnjs.

---

## v53

### Cambiado
- **El atajo de 7 min ahora es específico de patatas**: el botón "PATATAS · 7 min" sustituye al de 7 genérico. Al pulsarlo arranca un timer de 7 minutos con el nombre "Patatas", así que al terminar el tiempo sale PATATAS en grande. Los atajos 5, 9 y 12 y el tiempo manual siguen igual (cualquier otro tiempo de 7 min se puede poner a mano con el nombre que quieras).

---

## v52

### Cambiado
- **Fuera el botón "Tono"**: de momento solo hay un tono (los 4 tonos con pausa de 3 s).
- **Al terminar el tiempo, el nombre es el protagonista**: ocupa todo el panel en letra enorme (se ajusta solo a su largo) y "¡Tiempo!" queda pequeño arriba. Si el timer no tiene nombre, se ve "¡TIEMPO!" grande como antes.
- **Los nombres siempre se muestran en MAYÚSCULAS**, aunque los escribas en minúscula (casilla, filas, pantalla al sonar, pestaña y aviso del Reloj).

---

## v51

### Cambiado
- El panel del timer ocupa ahora el **50 %** de la pantalla.
- **El nombre del timer se ve mucho más grande**: centrado sobre el tiempo cuando hay uno solo, más grande en cada fila cuando hay varios, y enorme cuando suena.

---

## v50

### Añadido
- **Elegir tono al crear un timer o alarma**: botón discreto "♪ Tono 1 / Tono 2" junto al nombre. Al cambiarlo se oye una muestra. Cada timer recuerda su tono, y el último elegido se guarda para los siguientes. Tono 1 es el original (4 tonos + pausa de 3 s). Tono 2 es provisional.

---

## v49

### Cambiado
- **Melodía del timer**: ahora suenan 4 tonos seguidos y después una pausa de 3 segundos antes de repetir, hasta pulsar Detener.

---

## v48

### Cambiado
- El panel del timer ocupa ahora el **42 %** de la pantalla y el tiempo se ve mucho más grande (con un solo timer en marcha, el tiempo ocupa todo el ancho y los botones Pausar / Cancelar quedan debajo).
- **Aviso en los últimos 10 segundos**: la ventana parpadea en rojo hasta que termina el tiempo; al sonar queda en rojo fijo, como antes.

---

## v47

### Corregido
- **Ahora puedes tener varios timers y alarmas a la vez** (antes, al poner una alarma no podías poner un timer, y viceversa). Nueva pestaña **"Activos"** en el panel con todos los que están en marcha, cada uno con su tiempo, su barra, y sus botones Pausar / Cancelar. Para añadir otro, vuelve a la pestaña Timer o Alarma.
- Cuando suenan a la vez, se muestra uno cada vez ("+1 más") y la melodía sigue hasta detener todos.

---

## v46

### Añadido
- **Nombre opcional en el timer y la alarma**: casilla "Nombre (opcional)" en el panel. Si la rellenas, el nombre sale arriba mientras corre y en grande cuando suena (y en el título de la pestaña y en el aviso del Reloj de Android). Si no escribes nada, funciona igual que antes.

---

## v45

### Cambiado
- **El panel Admin ahora está dentro de Utilidades** (cuarta pestaña junto a Pesos, Conversión y Pedidos) y desaparece del menú inferior, que queda más limpio: Platos · Producción · Utilidades · Timer.
- El globo rojo de comentarios pendientes ahora aparece sobre **Utilidades** y sobre la pestaña Admin.
- Si al recargar la app estabas en el panel Admin, vuelve a él (ahora dentro de Utilidades).

---

## v44

### Mejorado
- **Timer y alarma más puntuales con la pestaña en segundo plano (PC)**: el conteo lo lleva un Web Worker y la melodía se programa por adelantado en el reloj de audio del navegador, así que suena a su hora aunque estés en otra pestaña o ventana. Además, la pestaña muestra "⏰ ¡Tiempo!" en el título mientras suena.

### Añadido
- **Opción "⏰ Reloj" (solo en Android)**: si está activada, al iniciar un timer o alarma se envía también a la app Reloj del móvil para que suene aunque la pantalla esté apagada. Si está activada no se puede pausar (el del Reloj seguiría corriendo), y al cancelar hay que cancelarlo también en el Reloj. En PC el botón no aparece.

---

## v43

### Añadido
- **Timer / Alarma** en el menú inferior (campana, entre Utilidades y Admin). Se abre como panel desde abajo (~30 % de la pantalla):
  - **Timer**: cuenta atrás con atajos de 5 · 7 · 9 · 12 min (un toque y arranca) o tiempo manual (`3,5` = 3 min 30 s, o `1:30`). Con pausa/continuar y cancelar.
  - **Alarma**: a una hora concreta (si ya pasó hoy, suena mañana).
  - Al terminar suena una melodía fuerte en bucle, con vibración, hasta pulsar **Detener** (no se cierra con el botón atrás ni con la X mientras suena).
  - Usa la hora real del móvil, se guarda si recargas la app y mantiene la pantalla encendida mientras corre.
  - El icono muestra un punto naranja si hay algo en marcha y la campana tiembla cuando suena.
  - La recarga automática de 15 min se salta si hay algo sonando o a punto de sonar.

---

## v42

### Añadido
- **Recarga automática cada 15 minutos**, para que una pantalla dejada abierta horas (el monitor del curro, por ejemplo) no se quede con datos desactualizados. No interrumpe si hay una edición sin guardar (se salta ese ciclo).
- **Al recargar, vuelve exactamente a donde estabas**: si estabas viendo la ficha de un plato o de una producción, sigue ahí después de la recarga en vez de saltar a la pantalla principal; el botón atrás se sigue comportando con normalidad.

---

## v41 — Revisión general (2ª pasada)

### Corregido
- **El mismo bug silencioso de v37, pero en "actualizar" en vez de "borrar".** Aprobar, descartar, marcar alto riesgo, resolver comentarios, renombrar categorías de producción y editar pesos/salmueras tenían el mismo fallo: si la sesión de admin había caducado, Supabase bloqueaba el cambio sin dar error, y la app decía "Guardado" aunque no se hubiera guardado nada. Arreglado en los 8 sitios donde se actualiza una fila por su id: ahora se comprueba que de verdad cambió algo, y si no, salta el aviso de sesión caducada en vez de mentir.

### Pendiente (menor, no urgente)
- Dos actualizaciones en bloque (reordenar producciones vinculadas, limpiar la lista de pedidos) se quedan fuera de este arreglo a propósito: ahí "0 filas afectadas" puede ser un resultado normal (lista vacía), no un fallo, así que habría que diseñarlo con más cuidado para no dar falsos avisos.

---

## v40 — Revisión general

### Corregido
- **`manifest.json` bloqueaba la orientación en "portrait".** Esto podía impedir que el modo pantalla ancha (v33-v39) llegara a mostrarse en el monitor táctil del curro si el sistema respeta ese bloqueo al instalar la PWA. Cambiado a `"any"`.
- **CSV import: dedupe también dentro del mismo pegado.** Si el CSV pegado repetía sin querer la misma fila dos veces, antes se colaban ambas (solo se comparaba contra lo ya guardado, no entre las propias líneas del pegado). Ahora también se comparan entre sí.

---

## v39

### Corregido
- **La hora del evento no aparecía en la lista general** (solo se veía en Admin). Ahora sale en ambos sitios, con el mismo formato: "Hoy, viernes 12 sept · 21:00 — Real Madrid - Barcelona".

---

## v38

### Añadido
- **Marcar eventos de "alto riesgo"** (mucho trabajo seguro). Nuevo icono de aviso (⚠️) en cada fila, tanto en Admin como en el modal general de eventos — solo tocable con sesión de admin. Al marcarlo, la fila se resalta en rojo en **toda la app**, incluida la lista que ve el personal sin login, para que salte a la vista de un vistazo.

---

## v37

### Corregido
- **Bug real: "Eliminar" podía no borrar nada, sin avisar.** Si la sesión de admin había caducado, Supabase bloqueaba el borrado por seguridad (RLS) pero no devolvía ningún error — la app decía "Eliminado" y lo quitaba de la pantalla, aunque la fila seguía intacta en la base de datos. Corregido en los 8 sitios donde se borra algo con confirmación (platos, producciones, avisos de eventos, comentarios, categorías de producción, pedidos, pesos y salmueras): ahora se comprueba que de verdad se borró una fila: si no, salta el aviso de "sesión caducada" y se reabre el login, en vez de mentir sobre si funcionó.

---

## v36

### Añadido
- **Días de antelación configurables por el admin.** Nuevo control dentro de Admin → Partidos y conciertos: elige cuántos días hacia delante se muestran en el aviso de eventos (antes fijo en 5). El ajuste es compartido para todo el equipo (guardado en Supabase, tabla nueva `app_settings`), no por dispositivo.
- **Etiqueta "Próximos eventos"** junto al icono del aviso, visible solo en pantallas anchas (monitor del curro); en móvil sigue siendo solo el icono, sin texto, para no ocupar espacio.

---

## v35

### Cambiado
- **Las etiquetas de categoría ya no ocupan una línea propia.** Quitada la fila de chips debajo del buscador; ahora escribir una categoría en el buscador (p. ej. "carne") filtra directamente todos los platos y producciones con esa categoría, igual que buscar por nombre. Gana una línea entera de pantalla en Platos y Producción.

---

## v34

### Cambiado
- **"Días con más trabajo previstos" ya no ocupa espacio en la pantalla.** Sustituido el banner desplegable por un icono discreto en la cabecera (junto al tema/Admin), con un contador y el mismo parpadeo naranja cuando hay algo nuevo sin ver. Al tocarlo se abre como ventana emergente, sin robar altura a la lista de recetas.
- **Más espacio vertical en pantallas anchas (monitor del curro).** Cabecera más compacta (nombre y subtítulo en una línea, menos relleno), menú inferior más ajustado — pensado para las pantallas panorámicas y no muy altas, donde antes quedaba poco hueco para ver las recetas cómodamente. En móvil vertical no cambia nada.

---

## v33

### Añadido
- **Diseño adaptable a pantallas anchas** (monitor táctil del curro, tablets), sin crear una app aparte — la misma app se reorganiza sola a partir de 900px de ancho:
  - Platos y Producción pasan de lista en columna única a una **rejilla de varias columnas**, aprovechando el espacio.
  - Fichas de detalle, editores, Utilidades y Admin mantienen un **ancho de lectura cómodo** (no se estiran de borde a borde).
  - Cabecera y menú inferior se centran y quedan compactos en vez de separarse a los extremos de una pantalla muy ancha.
  - En móvil (menos de 900px) todo sigue exactamente igual que hasta ahora.

---

## v32

### Cambiado
- **Ventana del banner ampliada a 5 días** de antelación (antes 3).
- **Detección de duplicados al importar CSV más robusta.** Ahora reconoce el mismo evento aunque Gemini lo redacte distinto entre una consulta y otra (equipos en otro orden, "vs" en vez de guion, etc.), comparando por contenido en vez de por texto exacto.
- **El banner del personal muestra siempre el día y la fecha**, incluso cuando es "Hoy" o "Mañana" (antes esas dos palabras sustituían al día; ahora van delante, ej. "Hoy, viernes 12 sept").

---

## v31

### Cambiado
- **"Visto" del banner de eventos ahora es compartido**, no por dispositivo: en cuanto alguien lo despliega en cualquier móvil, se marca como visto en la base de datos y deja de parpadear para todo el equipo, no solo para quien lo abrió.
- **Borrar un evento desde el banner del personal ahora requiere sesión de admin** (se revierte lo de v30): el icono de papelera solo aparece si has iniciado sesión como Chef. La lectura del banner y el "marcar como visto" siguen sin necesitar login.
- **Criterio de fútbol restringido a primera división masculina.** Excluidos explícitamente el fútbol femenino (Liga F, competiciones femeninas de cualquier tipo) y las categorías inferiores o filiales (Segunda División, Castilla, juveniles). Actualizado en `prompt_gemini_eventos.txt`.

---

## v30

### Añadido
- **El banner de eventos del personal ahora es plegable, llamativo y editable.**
  - Empieza plegado (solo el título), para no ocupar espacio.
  - Cuando hay un evento nuevo que ese dispositivo aún no ha visto, se pone en **naranja y parpadea** hasta que alguien lo despliega; en ese momento se marca como visto (guardado por dispositivo, ya que el personal no inicia sesión) y vuelve a su color normal.
  - Cada evento tiene ahora un botón de **borrar**, utilizable por cualquiera **sin necesidad de login**, para poder limpiar la lista manualmente (eventos ya pasados, o simplemente para ordenar).
- Nueva política de seguridad en Supabase (`important_dates_borrado_publico.sql`): permite borrar sin login, pero **solo** eventos ya aprobados — nunca sugerencias pendientes ni el resto de la base de datos.

---

## v29

### Cambiado
- **"Partidos y conciertos" ahora es desplegable en Admin.** Empieza plegado (mostrando solo el título y el número de pendientes, si hay) para no ocupar toda la pantalla; se toca para abrir y ver el botón de importar y las listas.

---

## v28

### Añadido
- **Importar eventos por CSV (sustituye al robot automático).** Nuevo botón "Importar CSV" en Admin → Partidos y conciertos: se pega ahí el CSV que genera Gemini (chat, no API) siguiendo un prompt fijo, separado por punto y coma. La app valida el formato, **descarta automáticamente los eventos que ya existan** (comparando fecha + categoría + título, sin distinguir mayúsculas ni tildes) y guarda el resto como sugerencias pendientes, dentro del mismo flujo de aprobación que ya existía.
- Se abandona el robot de GitHub Actions + API de Gemini (problemas recurrentes de cuota/facturación); el flujo manual con el chat de Gemini es más simple y fiable.

---

## v27

### Añadido
- **Avisos de partidos y conciertos importantes (Paso 1).** Nueva tabla `important_dates` en Supabase con estados pendiente/aprobado/descartado.
  - **Banner en la pantalla principal**, visible para todo el personal sin necesidad de login, que muestra los eventos aprobados dentro de los próximos 3 días (⚽ partido / 🎤 concierto / 📅 evento).
  - **Panel nuevo en Admin** ("Partidos y conciertos") para aprobar o descartar sugerencias, y para retirar avisos ya activos si un evento se aplaza o cancela.
  - Pendiente el **Paso 2**: el robot de GitHub Actions que llama a la IA a diario para generar esas sugerencias automáticamente.

---

## v26

### Añadido
- **Conversor "Tazas → g" por ingrediente.** Nueva pestaña en Utilidades → Conversión que convierte tazas, cucharadas (tbsp) y cucharaditas (tsp) a gramos —y al revés— según el ingrediente elegido, porque una taza de harina (120 g) no pesa lo mismo que una de azúcar (200 g) o de miel (340 g). Incluye 16 ingredientes habituales (harina, azúcares, mantequilla, arroz, sal, miel, cacao, líquidos, aceite, almendra molida, pan rallado...).

---

## v25

### Añadido
- **Eliminar avisos desde el panel Admin.** Además de "Resolver", ahora cada aviso (pendiente o resuelto) tiene un botón de papelera para borrarlo definitivamente, con confirmación previa.

### Usabilidad
- **El botón "Error" de las fichas ahora se llama "Reportar un error".** El texto anterior se confundía con un fallo de la app; el nuevo deja claro que sirve para avisar de un problema en la receta.

---

## v24 — Auditoría exhaustiva (2ª pasada)

### Corregido
- **Modales no sincronizados con el botón atrás.** Los modales de Comentar, Peso, Salmuera y Vincular se abrían sin registrar estado en el historial. Al pulsar atrás se cerraban, pero consumían el paso de la pantalla de detalle de debajo, descuadrando la navegación posterior. Ahora todos usan un sistema unificado (`openModalNav`) que registra su propio estado; el botón atrás cierra solo el modal y deja la navegación de fondo intacta.
- **Crash al abrir recetas/producciones con campos vacíos.** Si un registro tenía `ingredients`, `steps` o `allergens` en `null` (posible al insertar por SQL), abrir su detalle rompía la app entera. Ahora esos campos se normalizan a lista vacía al cargar los datos.
- **El multiplicador de cantidades aceptaba valores negativos**, mostrando todas las cantidades en negativo. Ahora se limita a un mínimo de 0,1.
- **El desplegable de búsqueda no se cerraba** al tocar fuera de él ni al cambiar de pestaña: quedaba flotando encima de la página nueva. Ahora se cierra en ambos casos (el texto buscado se conserva).
- **`goToRecipeFromProd`** (ir de una producción al plato que la usa) no guardaba la posición de scroll ni ocultaba la barra de navegación de forma consistente. Corregido.
- **`formatAmount`** ahora es robusto ante valores no numéricos (devuelve 0 en vez de "NaN").

### Usabilidad
- **Aviso claro cuando la sesión caduca.** Antes, si la sesión de admin expiraba, guardar o borrar fallaba con un genérico "Error al guardar" sin explicación, y podías reintentar sin fin creyendo que la app estaba rota. Ahora se detecta el fallo de permisos, se avisa "Tu sesión ha caducado" y se reabre el login automáticamente.
- **Foco automático al añadir ingredientes o pasos** en los editores: al pulsar "Añadir", el cursor va directo al campo nuevo, sin necesidad de un toque extra.

### Seguridad / robustez
- **Escapado HTML en todos los campos editables.** Nombres, descripciones, ingredientes, pasos y montaje de platos y producciones ahora se escapan al pintarse (antes solo se hacía en los comentarios). Evita que un carácter `<` en cualquier texto rompa el render o permita inyección.

### Limpieza
- Eliminada variable de estado muerta (`_pedidosIndex`).

---

## v23 — Auditoría completa (1ª pasada)

### Corregido
- **B1 · Lightbox no cerraba con el botón atrás de Android.** La foto de un plato quedaba encima mientras la app navegaba por debajo. Ahora `openLightbox` registra estado en el historial y el atrás lo cierra correctamente.
- **B2 · Selector de grupo de pedidos** tenía el mismo problema; añadido al manejador `popstate`.
- **B3 · XSS en el mensaje "Sin resultados"** del buscador (query sin escapar). Corregido.
- **B4 · Nombres con comilla simple** rompían el botón "Comentar". Corregido usando `data-name`.

---

## v22

### Eliminado
- **Sección "Mis Recetas" eliminada completamente** (pestaña del menú, páginas de lista/detalle/editor, todas las funciones JS y las variables de estado). La tabla `my_recipes` de Supabase se limpia con el archivo `borrar_my_recipes.sql`.

---

## v21

### Seguridad
- **Comentarios del personal escapados antes de mostrarse.** El formulario de comentarios es público (sin login), así que era texto no confiable; si alguien metía código HTML/script en un comentario, se ejecutaba al verlo el admin. Corregido: ahora se escapa siempre antes de pintarlo.

### Corregido
- **Botón "Reintentar" en el error de conexión.** Antes, si fallaba la carga inicial, el mensaje de error era un callejón sin salida — había que cerrar y reabrir la app. Ahora tiene un botón para reintentar sin recargar.
- **Parpadeo de tema al recargar en modo oscuro.** Con el modo oscuro activado, al abrir la app se veía un golpe de blanco durante una fracción de segundo antes de aplicar el tema oscuro. Corregido aplicándolo antes de pintar nada.

### Accesibilidad
- Añadido `aria-label` a los botones de solo icono (cambiar tema, borrar búsqueda, cerrar modales) para lectores de pantalla.

---

## v20

### Corregido
- **Botón atrás ahora funciona como un historial real.** Cambiar de pestaña (Platos / Producción / Utilidades / Mis Recetas / Admin) se guarda como un paso navegable; el botón atrás deshace cada paso uno a uno en vez de saltar siempre a la pantalla principal.
- **Aviso de cambios sin guardar siempre activo.** Antes, si abrías el editor desde dentro de una ficha de detalle (no desde la lista), el botón atrás cerraba el editor en silencio sin preguntar. Ahora el aviso de "cambios sin guardar" salta siempre, sin importar desde dónde se abrió el editor.
- **Cancelar una edición vuelve a la ficha correcta.** Editar un plato/producción desde su ficha de detalle y cancelar ahora te devuelve a esa misma ficha, en vez de mandarte al listado completo.
- **Scroll recordado al cambiar de pestaña.** Antes solo se recordaba la posición de scroll al entrar/salir de una ficha; ahora también se recuerda al moverse entre pestañas del menú inferior.

---

## v19

### Añadido
- Nueva categoría **"Sopas y salsas"** exclusiva de Mis Recetas (no afecta a las categorías de Platos), para clasificar salsas, aliños y cremas que no encajaban en Carnes/Pescados/Ensaladas/Postres.

---

## v18

### Añadido
- **Sección "Mis Recetas"**: pestaña privada en el menú inferior, oculta hasta iniciar sesión. Tabla propia en Supabase (`my_recipes`) con seguridad a nivel de fila: sin sesión, las recetas son invisibles incluso con la clave de la API en la mano.
- CRUD completo (crear, ver, editar, borrar) con el mismo estilo que Producción: ingredientes, pasos, alérgenos, multiplicador de cantidades.
- No aparece en la búsqueda global ni se mezcla con Platos o Producciones.

---

## v17

### Cambiado
- **Login de administrador real.** Sustituida la contraseña fija escrita en el código por un inicio de sesión auténtico contra Supabase Auth (`signInWithPassword`). La sesión persiste al recargar la app.

### Seguridad
- Activado **Row Level Security (RLS)** en todas las tablas de Supabase: lectura pública de fichas, envío de comentarios abierto, pero crear/editar/borrar restringido a usuarios autenticados. Antes, cualquiera con la clave anon (visible en el código) podía modificar o borrar toda la base de datos.

---

## v16

### Corregido
- **Parpadeo al cambiar de pantalla.** Las transiciones entre páginas mostraban un destello de un fotograma a opacidad completa antes de empezar a desvanecerse. Solucionado con `animation-fill-mode: both` y `backface-visibility: hidden`.

---

## v15

### Añadido
- Desactivado el gesto de **"pull-to-refresh"** (deslizar de arriba a abajo para recargar), típico del navegador y poco deseable en una PWA instalada (`overscroll-behavior-y: contain`).

---

## v14

### Añadido
- **Skeletons de carga**: tarjetas fantasma con efecto shimmer mientras llegan los datos de Supabase, en vez de pantalla vacía.
- **Imágenes con fundido de carga**: shimmer mientras cargan las fotos de los platos; degradado sutil en las fichas sin foto.
- **Números tabulares** en cantidades de ingredientes, conversor y multiplicador, para que no "bailen" al escalar raciones.

---

## v13

Versión de partida de esta sesión de trabajo (subida por el usuario). Punto base sobre el que se aplican los cambios anteriores.
