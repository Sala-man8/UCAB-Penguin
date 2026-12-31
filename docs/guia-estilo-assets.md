# T05 · Guía de estilo visual y registro de licencias de assets

Este documento define los lineamientos visuales de **UCAB-Penguin** para mantener coherencia entre avatares, NPCs, mapas, tilesets y UI, además del registro de licencias para las referencias del informe final (`T47`).

---

## 1. Dirección artística y dimensiones

- **Perspectiva:** Vista 2.5D *top-down* oblicua (estilo clásico *Club Penguin* / *Habbo* simplificado), donde el suelo es plano y los personajes muestran frente, espalda y perfiles.
- **Resolución base del canvas:** `640 × 360` px (relación `16:9`), escalado de forma responsiva con `image-rendering: pixelated` cuando se usen sprites pixel-art.
- **Tamaño de tile:** `32 × 32` px (grilla de `20 × 11` tiles visibles por sala).
- **Tamaño del avatar (pingüino):** `32 × 32` px base (hitbox de colisión centrada en los pies: `20 × 12` px).
- **Capas de renderizado (Z-order):**
  1. Fondo / cielo o borde del campus.
  2. Suelo y tileset base (`ground`).
  3. Objetos estáticos y zonas interactivas (`props`).
  4. Avatares y NPCs ordenados por coordenada `Y` (*Y-sorting*).
  5. Capas de ropa y accesorios sobre el avatar base (`base` → `outfit` → `accessory`).
  6. UI en mundo: etiquetas de nombre, emotes flotantes y burbujas de chat.

---

## 2. Paleta de colores oficial

| Uso | Hex | Descripción |
| :--- | :--- | :--- |
| Fondo oscuro UI | `#020617` | Fondo principal de la aplicación |
| Paneles / tarjetas | `#0f172a` | Superficie de tarjetas, chat e inventario |
| Bordes UI | `#1e293b` / `#334155` | Contornos sutiles de componentes |
| Acento UCAB / Azul | `#38bdf8` | Títulos, selección activa, Plaza Constanza Verolini |
| Acento Secundario | `#a78bfa` | Anfiteatro UCAB Guayana |
| NPC Guía / Dorado | `#eab308` | Color distintivo de NPCs y monedas/tokens |
| Éxito / ODS Verde | `#4ade80` | Estado conectado, acciones completadas |
| Alerta / Error | `#f87171` | Desconexión o errores de validación |

### Colores base disponibles para avatares
- Azul Cielo `#38bdf8`
- Verde Esmeralda `#4ade80`
- Amarillo Solar `#fbbf24`
- Rosa Coral `#f472b6`
- Violeta `#a78bfa`
- Rojo Coral `#fb7185`

---

## 3. Tipografía e íconos

- **Fuente principal UI:** `system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif` (sin dependencias externas pesadas; fallback limpio en cualquier navegador).
- **Fuente en Canvas:** `600 12px system-ui, sans-serif` para nombres, `12px` para burbujas de chat.
- **Íconos y emotes iniciales:** Emojis nativos Unicode (`👋`, `🐧`, `🎉`, `☕`, `💬`) mientras se integran íconos vectoriales/sprites propios en `T11`.

---

## 4. Registro de licencias de assets

| Asset / Recurso | Tarea | Autor / Fuente | Licencia | Notas de uso |
| :--- | :--- | :--- | :--- | :--- |
| Placeholders geométricos Canvas 2D | `T14` | Equipo UCAB-Penguin | Propia (MIT del repo) | Formas vectoriales dibujadas por código |
| Emojis Unicode del sistema | `T11` / `T35` | Sistema operativo / estándar Unicode | Estándar abierto | Sin archivos binarios redistribuidos |
| *(Por agregar: spritesheet avatar)* | `T09` | José Enrique Cedeño Sosa | Propia / CC0 | Completar al subir `client/public/assets/` |
| *(Por agregar: tilesets salas)* | `T15` | Equipo UCAB-Penguin | Propia / CC0 | Completar al subir tilesets finales |
