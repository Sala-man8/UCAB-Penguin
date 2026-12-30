import type { InventoryItemCategory } from '@ucab-penguin/shared';

export interface CatalogSeedItem {
  readonly id: string;
  readonly name: string;
  readonly category: InventoryItemCategory;
  readonly priceTokens: number;
  readonly spriteKey: string;
}

export const INITIAL_CATALOG_ITEMS: readonly CatalogSeedItem[] = Object.freeze<
  readonly CatalogSeedItem[]
>([
  Object.freeze<CatalogSeedItem>({
    id: 'outfit-ucab-hoodie',
    name: 'Sudadera UCAB',
    category: 'outfit',
    priceTokens: 10,
    spriteKey: 'outfit_ucab_hoodie',
  }),
  Object.freeze<CatalogSeedItem>({
    id: 'outfit-eco-shirt',
    name: 'Camisa Sostenible',
    category: 'outfit',
    priceTokens: 5,
    spriteKey: 'outfit_eco_shirt',
  }),
  Object.freeze<CatalogSeedItem>({
    id: 'outfit-solar-jacket',
    name: 'Chaqueta Solar',
    category: 'outfit',
    priceTokens: 15,
    spriteKey: 'outfit_solar_jacket',
  }),
  Object.freeze<CatalogSeedItem>({
    id: 'accessory-ucab-cap',
    name: 'Gorra UCAB',
    category: 'accessory',
    priceTokens: 5,
    spriteKey: 'accessory_ucab_cap',
  }),
  Object.freeze<CatalogSeedItem>({
    id: 'accessory-sun-glasses',
    name: 'Lentes de Sol',
    category: 'accessory',
    priceTokens: 10,
    spriteKey: 'accessory_sun_glasses',
  }),
  Object.freeze<CatalogSeedItem>({
    id: 'accessory-eco-backpack',
    name: 'Morral Ecológico',
    category: 'accessory',
    priceTokens: 15,
    spriteKey: 'accessory_eco_backpack',
  }),
]);
