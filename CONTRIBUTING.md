# Guía de contribución y convención de commits

Este documento define cómo trabajaremos en equipo en **UCAB-Penguin** para mantener un historial de Git limpio, progresivo y trazable (evaluado en el 15% de la nota y base de la Sección 5 del informe).

---

## 1. Configuración inicial (una sola vez por integrante)

Cada integrante debe hacer commits desde **su propia cuenta de GitHub**:

```bash
git config user.name "Tu Nombre"
git config user.email "tu-correo-de-github@ejemplo.com"
```

---

## 2. Flujo de trabajo (sin Pull Requests)

No usaremos Pull Requests para mantener el flujo ágil en el plazo de entrega. Antes de subir cambios:

1. **Baja lo último primero:**
   ```bash
   git pull origin main
   ```
2. **Haz commits pequeños y enfocados** en la tarea que estás trabajando (evita juntar varias tareas en un solo commit).
3. **Sube tus cambios:**
   ```bash
   git push origin main
   ```

> Si trabajas en una rama local temporal para probar algo, intégrala a `main` apenas funcione y recuerda **no dejar commits sin subir**.

---

## 3. Convención formal de commits

**Formato obligatorio:**

```text
<tipo>(<alcance>): <T##> <nombre o descripción breve de la tarea>
```

- **`<tipo>`:**
  - `feat`: nueva funcionalidad.
  - `fix`: corrección de un error.
  - `docs`: documentación o informe (`/docs`, `README.md`, etc.).
  - `art`: sprites, tilesets, mapas, íconos o fuentes.
  - `refactor`: reorganización de código sin cambiar su comportamiento.
  - `style`: formato, CSS o ajustes visuales menores.
  - `test`: pruebas unitarias, de integración o concurrencia.
  - `chore`: configuración del repo, dependencias o mantenimiento.
- **`<alcance>`** *(opcional pero recomendado)*: módulo afectado (`client`, `server`, `shared`, `chat`, `auth`, `constanza`, `anfiteatro`, `db`, `informe`, etc.).
- **`<T##>`** *(obligatorio)*: código de la tarea en Notion (`T01`, `T08`, `T28`, etc.).
- **Descripción:** en español, breve, clara y en tiempo presente/imperativo, mencionando el nombre o parte de la tarea realizada.

### Ejemplos correctos
```text
chore(repo): T01 agrega guía de contribución y convención de commits
feat(server): T21 implementa aislamiento de eventos por sala
feat(chat): T28 agrega filtro de palabras no permitidas
art(avatar): T09 añade spritesheet base con animaciones de caminar
fix(client): T27 corrige colisión en diagonal del click-to-move
docs(informe): T32 redacta sección de arquitectura y paradigmas
test(db): T42 prueba concurrencia en acreditación de monedas
```

### Ejemplos incorrectos (evitar)
```text
fix
cambios
subiendo lo de hoy
ya casi
asdf
```

---

## 4. Reglas importantes de evaluación continua

- **Commits diarios y progresivos:** no se aceptan entregas masivas de última hora.
- **Trazabilidad individual:** los 4 integrantes deben registrar aportes significativos desde su propia cuenta.
- **Seguridad:** **nunca** subir archivos `.env`, claves de API ni credenciales de Supabase al repositorio. Usar `.env.example` para documentar las variables.
- **Cierre (06/01/2027):** se congela `main`, se sube el informe PDF en `/docs` y se crea el tag `v1.0-final`.
