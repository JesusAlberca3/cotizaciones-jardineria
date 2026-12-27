# Cotizaciones de Jardinería Mendoza

Página pública para que un cliente llene sus datos, elija servicios y envíe la solicitud por correo, WhatsApp o ambos.

- WhatsApp: +52 56 2376 9047
- Correo: jardineriaintegralmendoza@gmail.com

Los precios salen de `data/precios.json`, armado con la lista de `datos/Precios para cotización.xlsx`.

## Ver la demo en esta computadora

```bash
python3 -m http.server 8080
```

Abre [http://localhost:8080](http://localhost:8080).

## Publicar gratis

Este sitio es estático: no necesita servidor de pago. El camino más simple es GitHub Pages, alimentado desde este mismo repositorio.

1. Sube el repo a GitHub.
2. En el repositorio: **Settings → Pages**.
3. Source: **Deploy from a branch**.
4. Branch: `main` y carpeta `/ (root)`.
5. La página queda en `https://<usuario>.github.io/cotizaciones-jardineria/`.

Cada cambio que subas a `main` se publica solo.

## Cómo llegan las cotizaciones

No hay servidor de pago ni mensualidad.

- **WhatsApp:** abre `wa.me/525623769047` con el mensaje ya armado. El cliente solo confirma el envío.
- **Correo:** abre Gmail o la app de correo del cliente con destinatario `jardineriaintegralmendoza@gmail.com` y el mensaje listo. El cliente confirma el envío.

Así la página puede vivir en GitHub Pages, que es hosting estático y gratuito.

## Cambiar fotos de los servicios

Las tarjetas usan archivos en `assets/servicios/`. Sustituye cada SVG por una foto real, por ejemplo:

- `assets/servicios/poda-arbol.jpg`

Luego actualiza la ruta `imagen` de ese servicio en `data/precios.json`.

## Actualizar precios

Edita `data/precios.json` o vuelve a exportar la lista desde el Excel y ajusta ese archivo. La página lee el JSON al abrirse.
