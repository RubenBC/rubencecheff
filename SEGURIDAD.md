# Seguridad de RubenceChef

La app no está certificada en ninguna norma. Aquí están los procedimientos básicos.

## Copia de seguridad
Una vez por semana: **Admin → Sistema → Guardar copia completa**. Descarga un `.zip` con `datos.json` (todas las tablas), `fotos/` y `melodias/`. Hay que guardarlo fuera del dispositivo. El PDF del recetario no sirve para recuperar datos.

No incluye las cuentas de acceso, el historial de cambios ni la estructura de la base de datos.

## Recuperar datos
1. No borrar nada más y hacer antes una copia del estado actual.
2. Si es un cambio suelto, mirar la tabla `change_log`: la columna `before` guarda la fila completa como estaba.
3. Si es una pérdida grande, usar `datos.json`. Con el contenido de `tablas.recipes` (y así con cada tabla):
   ```sql
   insert into public.recipes
   select * from jsonb_populate_recordset(null::public.recipes, '<filas>'::jsonb)
   on conflict (id) do nothing;
   ```
   Orden: `recipes`, `productions`, `recipe_productions` y después el resto. En `order_items` y `app_settings` la clave es `key`.
4. Volver a subir las fotos al bucket `recipe-photos` con el mismo nombre.
5. Comprobar el número de filas y abrir varios platos con sus alérgenos.

## Si hay un incidente
1. Cambiar en Supabase la contraseña de la cuenta afectada y cerrar sus sesiones.
2. Guardar los registros de Supabase y el `change_log` de esas horas.
3. Comprobar los alérgenos con la última copia antes de volver a usar la app.
4. Apuntar qué pasó, cuándo y a quién afecta. Si hay datos personales en riesgo, avisar al responsable de los datos: el RGPD da 72 horas para notificar a la AEPD.

## Si alguien deja el equipo
Cambiar la contraseña de cocina y cerrar todas sus sesiones.

## Librerías
Están en `js/vendor/`, con la versión en el nombre. Se revisan cada tres meses con `npm audit`. Al actualizar una hay que cambiar el nombre del archivo y probar los PDF, la radio y el acceso.

## Avisar de un fallo
Decírselo a Rubén Bejarano en persona o por correo, no en un issue público.
