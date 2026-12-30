# Modelo de Datos y Control de Concurrencia — UCAB-Penguin

## 1. Arquitectura de Persistencia

La capa de persistencia de **UCAB-Penguin** utiliza **PostgreSQL** gestionado en **Supabase** e instrumentado mediante **Prisma ORM v6** (`@prisma/client`). La configuración separa dos canales de conexión en el esquema (`server/prisma/schema.prisma`):

- `DATABASE_URL`: apunta al *Transaction Pooler* (PgBouncer en puerto `6543` con `?pgbouncer=true`) para multiplexar de forma eficiente las conexiones efímeras del servidor HTTP/WebSocket en tiempo de ejecución.
- `DIRECT_URL`: apunta a la conexión directa de PostgreSQL (puerto `5432`), utilizada exclusivamente por Prisma CLI para ejecutar migraciones DDL (`prisma migrate`).

Todas las entidades y columnas se exponen en `camelCase` hacia TypeScript y se mapean mediante `@map` / `@@map` a identificadores `snake_case` en PostgreSQL.

---

## 2. Diagrama Entidad-Relación

```mermaid
erDiagram
    users ||--o| avatars : "posee (1:1)"
    users ||--o| wallets : "titular (1:1)"
    users ||--o{ inventory_items : "almacena (1:N)"
    items ||--o{ inventory_items : "referencia (1:N)"
    users ||--o{ minigame_scores : "registra (1:N)"
    users |o--o{ audit_logs : "genera (0..1:N)"

    users {
        string id PK
        string username UK
        string password_hash
        datetime created_at
        datetime updated_at
    }

    avatars {
        string id PK
        string user_id FK "UNIQUE"
        string base_color
        string outfit_id
        string accessory_id
        datetime updated_at
    }

    wallets {
        string id PK
        string user_id FK "UNIQUE"
        int tokens
        int version
        datetime updated_at
    }

    items {
        string id PK
        string name
        item_category category
        int price_tokens
        string sprite_key
        datetime created_at
    }

    inventory_items {
        string id PK
        string user_id FK
        string item_id FK
        int quantity
        boolean equipped
        datetime acquired_at
    }

    minigame_scores {
        string id PK
        string user_id FK
        minigame_type minigame_id
        int score
        int tokens_awarded
        string claim_id UK
        datetime created_at
    }

    audit_logs {
        string id PK
        string user_id FK "NULLABLE"
        string event
        json metadata
        datetime created_at
    }
```

---

## 3. Especificación de Tablas y Tipos Enumerados

### Tipos enumerados

- `item_category` (`ItemCategory`): `outfit`, `accessory`, `collectible`.
- `minigame_type` (`MinigameType`): `solar_panels` (Paneles Solares en el techo de Constanza Verolini) y `trash_collection` (Recolección de Basura en el Anfiteatro).

### Tablas relacionales

1. **`users` (`User`)**: almacena las credenciales e identidad de cada jugador (`id` UUID, `username` único, `password_hash` y marcas de tiempo `created_at` / `updated_at`). Actúa como entidad raíz de las relaciones 1:1 (`avatars`, `wallets`) y 1:N (`inventory_items`, `minigame_scores`, `audit_logs`).
2. **`avatars` (`Avatar`)**: estado visual persistente del avatar asociado 1:1 a un usuario (`user_id` único con `ON DELETE CASCADE`). Conserva el color base (`base_color`, por defecto `#3b82f6`) y las referencias opcionales a los cosméticos equipados (`outfit_id`, `accessory_id`).
3. **`wallets` (`Wallet`)**: billetera virtual asociada 1:1 a cada usuario (`user_id` único con `ON DELETE CASCADE`). Registra el saldo entero no negativo de `tokens` (por defecto `0`) y el contador monótono `version` (por defecto `0`) empleado para control de concurrencia optimista.
4. **`items` (`Item`)**: catálogo maestro de cosméticos disponibles en la tienda del lobby (**Casa del Estudiante**). Utiliza un identificador semántico inmutable tipo *slug* (`id`, p. ej. `outfit-ucab-hoodie`), nombre visible (`name`), categoría (`category`), costo en tokens (`price_tokens`, múltiplo de `5`) y clave de recurso gráfico (`sprite_key`). Se inicializa de forma idempotente mediante `upsert` en `server/prisma/seed.ts`.
5. **`inventory_items` (`InventoryItem`)**: tabla asociativa entre usuarios y cosméticos adquiridos (`user_id` con `ON DELETE CASCADE`, `item_id` con `ON DELETE RESTRICT`). Incluye `quantity`, bandera `equipped`, fecha de adquisición (`acquired_at`) y la restricción compuesta `UNIQUE (user_id, item_id)` que impide duplicar el mismo artículo en el inventario de un jugador.
6. **`minigame_scores` (`MinigameScore`)**: historial inmutable de partidas finalizadas por usuario (`user_id` con `ON DELETE CASCADE`), tipo de minijuego (`minigame_id`), puntaje obtenido (`score`), recompensa otorgada (`tokens_awarded`) y token de reclamo único (`claim_id` con restricción `UNIQUE`). Posee el índice compuesto `(user_id, minigame_id)` para consultas de progreso y tablas de clasificación.
7. **`audit_logs` (`AuditLog`)**: bitácora de eventos relevantes de seguridad y economía (`event`, carga estructurada opcional `metadata` en JSON y `created_at`). La clave foránea `user_id` es anulable con política `ON DELETE SET NULL` para preservar la trazabilidad histórica incluso si una cuenta es eliminada, apoyada por el índice compuesto `(event, created_at)`.

---

## 4. Prevención de Condiciones de Carrera

En un entorno multijugador concurrente donde un mismo cliente o múltiples pestañas pueden emitir peticiones simultáneas de compra o reclamo de recompensas, el modelo incorpora dos invariantes a nivel de esquema de base de datos:

### 4.1 Bloqueo optimista en billeteras (`wallets.version`)

Para evitar actualizaciones perdidas (*lost updates*) y sobregiros de saldo (*double-spending*) durante compras concurrentes en la tienda de **Casa del Estudiante** o acreditaciones simultáneas:

1. La transacción lee el estado actual `(tokens, version)` de la fila en `wallets`.
2. Valida las reglas de negocio (p. ej. `tokens >= price_tokens`).
3. Ejecuta una actualización atómica condicionada a la versión leída:
   `UPDATE wallets SET tokens = tokens - :precio, version = version + 1 WHERE user_id = :uid AND version = :expectedVersion AND tokens >= :precio`.
4. Si dos transacciones compiten sobre la misma versión `v`, PostgreSQL serializa la escritura a nivel de fila: la primera incrementa `version` a `v + 1` y confirma la creación de `inventory_items`; la segunda afecta `0` filas, detecta la colisión de concurrencia y aborta (o reintenta con lectura fresca) sin permitir saldos negativos ni cobros inconsistentes.

### 4.2 Idempotencia en recompensas de minijuegos (`minigame_scores.claim_id`)

Cada partida completada otorga una recompensa fija de `5` tokens y está identificada por un `claim_id` único generado para esa sesión de juego:

1. La acreditación ejecuta en una única transacción de base de datos la inserción en `minigame_scores` (con `claim_id`) y el incremento de `wallets.tokens` (`+5`, junto con `version + 1`).
2. Debido al índice único `UNIQUE (claim_id)` en PostgreSQL, cualquier reintento de red, doble clic del usuario o intento de repetición (*replay*) del evento `minigame:finished` con el mismo `claim_id` provoca una violación de unicidad (`P2002`).
3. La transacción duplicada se revierte íntegramente antes de modificar `wallets`, garantizando semántica *exactamente una vez* en la entrega de los `5` tokens.
