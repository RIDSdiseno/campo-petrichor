# Campo Petrichor — Frontend (Netlify)

Sitio público y sistema interno de Campo Petrichor (React 18 + Vite). La API vive en un servicio aparte (backend en Railway).

## Publicar en Netlify
1. *Add new site → Import from Git* y elige este repositorio. Netlify toma la configuración de `netlify.toml` (build `npm run build`, carpeta `dist`, Node 22).
2. *Site configuration → Environment variables*: **`BACKEND_URL`** = dirección pública del backend en Railway, con `https` y sin barra final (por ejemplo `https://campo-petrichor-backend.up.railway.app`).
   **Sin `BACKEND_URL` se publica la versión de demostración**: el sitio y el sistema funcionan con datos de ejemplo incluidos en el sitio, sin backend, y nada se guarda (aviso visible en pantalla). Sirve para mostrarlo antes de tener el backend.
3. Despliega. Todo lo que va a `/api/*` y `/pago/*` se reenvía al backend (`dist/_redirects`, generado al compilar), así el sitio y la API comparten dominio y la sesión funciona sin CORS.
4. En el backend (Railway), pon en `PUBLIC_URL` la dirección final de este sitio.

## Trabajar en local
```bash
npm install
npm run dev        # http://localhost:5173 (espera el backend en http://127.0.0.1:3890; cambia con API_LOCAL)
npm run build      # compila en dist/
npm run build:demo # versión de demostración en dist-demo/ (lista para arrastrar a Netlify)
node scripts/capturar-demo.mjs   # regenera los datos de ejemplo de la demo (usa ../backend con datos ficticios)
```

Textos editables: `src/config/site.js` y `src/data/content.js`. Fotos: `public/fotos/`.
Sitio y sistema creados por RIDS (rids.cl).
