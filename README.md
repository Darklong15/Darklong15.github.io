# Darklong15.github.io

Portafolio técnico de Eriberto Orozco (@Darklong15) — Astro, TypeScript y GitHub Pages.

## Desarrollo local

Usa Node.js 24.15.0 LTS, la versión fijada en `.nvmrc` que también usa GitHub Actions.

| Comando | Para qué sirve |
| --- | --- |
| `npm ci` | Instala las dependencias de `package-lock.json`. |
| `npm run dev` | Inicia el servidor de desarrollo. |
| `npm run check` | Verifica los tipos con Astro. |
| `npm run build` | Genera el sitio estático en `dist/`. |
| `npm run preview` | Sirve la compilación local en `http://localhost:4321/`. |

## GitHub Pages

En **Settings → Pages → Build and deployment → Source**, selecciona **GitHub Actions**.
El flujo verifica y compila los pull requests hacia `main`, los pushes a `main` y las ejecuciones manuales.
Las ejecuciones en `main` publican `dist/` mediante el entorno `github-pages` si las verificaciones y la compilación terminan correctamente.

URL prevista del sitio [darklong15.github.io](https://darklong15.github.io/).
