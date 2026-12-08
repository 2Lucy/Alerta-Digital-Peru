# Alerta Digital Perú

Prototipo académico de una plataforma web para identificar señales de alerta en publicaciones digitales.

## Requisitos
- Node.js instalado (recomendado: versión 20 o superior).
- npm.

## Instalación en Windows PowerShell

1. Descomprime el archivo ZIP.
2. Abre PowerShell dentro de la carpeta `alerta-digital-peru`.
3. Instala las dependencias:

```powershell
npm.cmd install
```

4. Inicia el servidor:

```powershell
npm.cmd run dev
```

5. Abre en el navegador la dirección que muestra Vite, normalmente:

`http://localhost:5173/`

## Crear versión de producción

```powershell
npm.cmd run build
```

Los archivos finales se guardan en la carpeta `dist`.

## Alcance y limitaciones

Esta versión utiliza reglas sencillas para identificar señales de alerta en el texto, como lenguaje urgente, expresiones sensacionalistas, ausencia de fuentes y solicitudes de difusión masiva.

**No verifica la veracidad de una noticia ni utiliza un modelo de IA.** Un resultado de bajo riesgo no significa que la publicación sea verdadera. La herramienta es un prototipo educativo para demostrar un flujo inicial de revisión y orientar al usuario hacia fuentes confiables.

Para una verificación factual real sería necesario integrar fuentes de datos verificadas, procedimientos editoriales y revisión humana.
