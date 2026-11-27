# Gym Status

PWA para registrar los pesos del gimnasio y ver qué hiciste la última vez.
Los datos se guardan solo en el dispositivo (IndexedDB); se pueden exportar/importar en JSON desde Ajustes.

## Desarrollo

```sh
npm install
npm run dev -- --host   # abre la URL de red desde el móvil (misma WiFi)
npm run build
```

## Despliegue

Cada push a `main` se publica en GitHub Pages mediante `.github/workflows/deploy.yml`.
En el móvil (Chrome) abre la URL y pulsa ⋮ → "Instalar aplicación".
