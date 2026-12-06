import { useEffect, useMemo, useState } from 'react';
import { CATEGORIES, CategoryItem, PRODUCTS, ProductItem } from '../data/catalogue';
import { api, CatalogSKU } from '../services/api';
import { assetUrl } from '../utils/assetUrl';

export interface LiveProductItem extends ProductItem {
  id?: number;
  inStock: boolean;
  fromDatabase: boolean;
}

const staticBySku = new Map<string, ProductItem>(
  PRODUCTS.map((p) => [p.sku.trim().toUpperCase(), p])
);

const staticCategoriesByCode = new Map<string, CategoryItem>(
  CATEGORIES.map((c) => [c.code.toUpperCase(), c])
);

function inferCanonicalCategory(rawCategory: string, skuCode: string): CategoryItem | null {
  const haystack = `${rawCategory || ''} ${skuCode || ''}`.toLowerCase();
  if (/chicken|non-veg|momo|nugget|patty|poultry|\bchk\b/.test(haystack)) {
    return staticCategoriesByCode.get('CHICKEN') || null;
  }
  if (/bakery|bun|pizza\s*base|tortilla|wrap|bread/.test(haystack)) {
    return staticCategoriesByCode.get('BAKERY') || null;
  }
  if (/syrup|mojito|crush|\bmoj\b/.test(haystack)) {
    return staticCategoriesByCode.get('SYRUPS') || null;
  }
  if (/spice|season|chilli|oregano|marinade|breading|\bspi\b/.test(haystack)) {
    return staticCategoriesByCode.get('SPICES') || null;
  }
  if (/pack|box|bucket|cup|paper|tissue|dispos|\bpkg\b/.test(haystack)) {
    return staticCategoriesByCode.get('PACKAGING') || null;
  }
  if (/sauce|mayo|ketchup|jalapeno|baby\s*corn|mushroom|panko|\bsau\b/.test(haystack)) {
    return staticCategoriesByCode.get('SAUCES') || null;
  }
  if (/dairy|cheese|mozzarella|paneer|cream|butter|sweet\s*corn|\bche\b/.test(haystack)) {
    return staticCategoriesByCode.get('DAIRY') || null;
  }
  if (/veg|fries|aloo|tikki|smile/.test(haystack)) {
    return staticCategoriesByCode.get('VEG') || null;
  }
  return null;
}

function mapSkuToLiveProduct(skuRow: CatalogSKU): LiveProductItem {
  const key = (skuRow.sku || '').trim().toUpperCase();
  const staticMatch = staticBySku.get(key);
  const directCat = staticCategoriesByCode.get((skuRow.category || '').trim().toUpperCase());
  const inferredCat = directCat || inferCanonicalCategory(skuRow.category || '', key);

  const categoryCode =
    staticMatch?.categoryCode ||
    inferredCat?.code ||
    (skuRow.category || 'GENERAL')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .slice(0, 24) ||
    'GENERAL';

  const categoryName =
    inferredCat?.name ||
    staticMatch?.categoryName ||
    (skuRow.category || 'Wholesale Items').trim();

  const fallbackImg =
    staticMatch?.image ||
    inferredCat?.image ||
    assetUrl('/assets/products/triken_chicken_momos_pack_details.jpg');

  return {
    id: skuRow.id,
    sku: skuRow.sku,
    categoryCode,
    categoryName,
    name: skuRow.name || staticMatch?.name || skuRow.sku,
    brand: skuRow.brand || staticMatch?.brand || 'RAIS Agencies',
    pack: skuRow.pack_size || staticMatch?.pack || 'Standard Commercial Pack',
    hsn: skuRow.hsn_code ?? staticMatch?.hsn ?? '',
    price: skuRow.selling_price ?? staticMatch?.price,
    image: fallbackImg,
    isFeatured: staticMatch?.isFeatured ?? skuRow.is_commercial_focus,
    description:
      skuRow.description ||
      staticMatch?.description ||
      `${skuRow.name} wholesale supply by RAIS Agencies Rayachoty.`,
    keywords: staticMatch?.keywords,
    inStock: skuRow.in_stock !== false,
    fromDatabase: true,
  };
}

let cachedProducts: LiveProductItem[] = PRODUCTS.map((p) => ({
  ...p,
  inStock: true,
  fromDatabase: false,
}));
let cachedIsLive = false;
let lastFetchedAt = 0;
let inFlightPromise: Promise<LiveProductItem[]> | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

async function fetchLiveCatalog(force = false): Promise<LiveProductItem[]> {
  const now = Date.now();
  if (!force && cachedIsLive && now - lastFetchedAt < 5000) {
    return cachedProducts;
  }
  if (inFlightPromise && !force) {
    return inFlightPromise;
  }
  inFlightPromise = api
    .listSkus()
    .then((rows) => {
      if (Array.isArray(rows) && rows.length > 0) {
        const mapped = rows
          .filter((r) => Boolean(r && r.sku))
          .map(mapSkuToLiveProduct);
        if (mapped.length > 0) {
          cachedProducts = mapped;
          cachedIsLive = true;
          lastFetchedAt = Date.now();
          notifyListeners();
        }
      }
      return cachedProducts;
    })
    .catch(() => cachedProducts)
    .finally(() => {
      inFlightPromise = null;
    });
  return inFlightPromise;
}

export function invalidateCatalogCache() {
  lastFetchedAt = 0;
  void fetchLiveCatalog(true);
}

export function useCatalogProducts() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const cb = () => setTick((t) => t + 1);
    listeners.add(cb);
    void fetchLiveCatalog(false);
    return () => {
      listeners.delete(cb);
    };
  }, []);

  const stockMap = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const p of cachedProducts) {
      map[p.sku] = p.inStock;
    }
    return map;
  }, [cachedProducts]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    const extras = new Map<string, CategoryItem>();
    for (const p of cachedProducts) {
      counts.set(p.categoryCode, (counts.get(p.categoryCode) || 0) + 1);
      if (!staticCategoriesByCode.has(p.categoryCode.toUpperCase()) && !extras.has(p.categoryCode)) {
        extras.set(p.categoryCode, {
          code: p.categoryCode,
          name: p.categoryName,
          description: `Commercial wholesale ${p.categoryName} supplied from RAIS Agencies depot.`,
          itemCount: 0,
          accent: 'from-cyan-500/20 to-blue-500/20',
          iconName: 'Package',
          image: assetUrl('/images/ref-assets/cat_packaging_ice.png'),
        });
      }
    }
    const base = CATEGORIES.map((c) => ({
      ...c,
      itemCount: counts.get(c.code) ?? c.itemCount,
    }));
    extras.forEach((cat, code) => {
      base.push({ ...cat, itemCount: counts.get(code) || 0 });
    });
    return base;
  }, [cachedProducts]);

  return {
    products: cachedProducts,
    stockMap,
    categories,
    isLive: cachedIsLive,
    refresh: () => fetchLiveCatalog(true),
  };
}
