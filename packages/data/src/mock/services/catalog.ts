import { money, type Product } from '@kabi/core';
import type { CatalogService, ProductDraft } from '../../contracts';
import { AppError, notFound } from '../../errors';
import {
  newId,
  normalizeText,
  nowIso,
  paginate,
  simulateNetwork,
  type MockRuntime,
} from '../runtime';

export function createMockCatalogService(rt: MockRuntime): CatalogService {
  const findProduct = (id: string) => {
    const product = rt.store.read().products.find((p) => p.id === id);
    if (!product) throw notFound('Produit');
    return product;
  };

  const updateProduct = async (id: string, apply: (p: Product) => void) => {
    findProduct(id);
    return rt.store.mutate((db) => {
      const p = db.products.find((x) => x.id === id) as Product;
      apply(p);
      p.updatedAt = nowIso(rt);
      return p;
    });
  };

  return {
    async listStorefronts(query = {}) {
      await simulateNetwork(rt);
      const search = query.search ? normalizeText(query.search) : null;
      const items = rt.store
        .read()
        .storefronts.filter((s) => s.isPublished)
        .filter((s) => !query.cityId || s.cityId === query.cityId)
        .filter((s) => !query.districtId || s.districtId === query.districtId)
        .filter((s) => !query.sector || s.sector === query.sector)
        .filter((s) => !search || normalizeText(`${s.name} ${s.tagline ?? ''}`).includes(search));
      return paginate(items, query);
    },

    async getStorefront(slug) {
      await simulateNetwork(rt);
      const storefront = rt.store.read().storefronts.find((s) => s.slug === slug && s.isPublished);
      if (!storefront) throw notFound('Commerce');
      return storefront;
    },

    async listProducts(query = {}) {
      await simulateNetwork(rt);
      const db = rt.store.read();
      const cityOf = new Map(db.partners.map((p) => [p.id, p.cityId]));
      const search = query.search ? normalizeText(query.search) : null;
      const items = db.products
        .filter((p) => !query.partnerId || p.partnerId === query.partnerId)
        .filter((p) => !query.cityId || cityOf.get(p.partnerId) === query.cityId)
        .filter((p) => !query.sector || p.sector === query.sector)
        .filter((p) => (query.status ? p.status === query.status : true))
        .filter(
          (p) =>
            !search || normalizeText(`${p.name} ${p.description} ${p.category}`).includes(search),
        );
      const sorted = [...items];
      switch (query.ordering) {
        case 'price_asc':
          sorted.sort((a, b) => a.price.amount - b.price.amount);
          break;
        case 'price_desc':
          sorted.sort((a, b) => b.price.amount - a.price.amount);
          break;
        case 'name':
          sorted.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
          break;
        default:
          sorted.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
      }
      return paginate(sorted, query);
    },

    async getProduct(id) {
      await simulateNetwork(rt);
      return findProduct(id);
    },

    async createProduct(partnerId, draft: ProductDraft) {
      await simulateNetwork(rt);
      if (!rt.store.read().partners.some((p) => p.id === partnerId)) throw notFound('Partenaire');
      if (draft.stock <= 0 && !draft.madeToOrder) {
        throw new AppError(
          'validation_error',
          'Publiez uniquement un produit effectivement en stock.',
          { fieldErrors: { stock: ['Le stock doit être supérieur à zéro.'] } },
        );
      }
      return rt.store.mutate((db) => {
        const product: Product = {
          id: newId('prd', rt),
          partnerId,
          sector: draft.sector,
          category: draft.category,
          name: draft.name,
          description: draft.description,
          imageUrl: draft.imageUrl,
          price: money(draft.price),
          stock: draft.stock,
          status: 'available',
          madeToOrder: draft.madeToOrder,
          leadTimeMinutes: draft.leadTimeMinutes,
          portion: draft.portion,
          allergens: draft.allergens,
          isFeatured: false,
          updatedAt: nowIso(rt),
        };
        db.products.unshift(product);
        return product;
      });
    },

    async updateProduct(id, patch) {
      await simulateNetwork(rt);
      return updateProduct(id, (p) => {
        if (patch.name !== undefined) p.name = patch.name;
        if (patch.description !== undefined) p.description = patch.description;
        if (patch.category !== undefined) p.category = patch.category;
        if (patch.sector !== undefined) p.sector = patch.sector;
        if (patch.price !== undefined) p.price = money(patch.price);
        if (patch.stock !== undefined) p.stock = patch.stock;
        if (patch.madeToOrder !== undefined) p.madeToOrder = patch.madeToOrder;
        if (patch.leadTimeMinutes !== undefined) p.leadTimeMinutes = patch.leadTimeMinutes;
        if (patch.imageUrl !== undefined) p.imageUrl = patch.imageUrl;
        if (patch.portion !== undefined) p.portion = patch.portion;
        if (patch.allergens !== undefined) p.allergens = patch.allergens;
      });
    },

    async withdrawProduct(id) {
      await simulateNetwork(rt);
      return updateProduct(id, (p) => {
        p.status = 'withdrawn';
      });
    },

    async publishProduct(id) {
      await simulateNetwork(rt);
      const product = findProduct(id);
      if (product.stock <= 0 && !product.madeToOrder) {
        throw new AppError(
          'validation_error',
          'Vérifiez le stock avant de remettre ce produit en ligne.',
        );
      }
      return updateProduct(id, (p) => {
        p.status = 'available';
      });
    },

    async setStock(id, stock) {
      await simulateNetwork(rt);
      if (!Number.isInteger(stock) || stock < 0) {
        throw new AppError('validation_error', 'Le stock doit être un nombre entier positif.');
      }
      return updateProduct(id, (p) => {
        p.stock = stock;
        if (stock === 0 && !p.madeToOrder && p.status === 'available') p.status = 'out_of_stock';
        if (stock > 0 && p.status === 'out_of_stock') p.status = 'available';
      });
    },
  };
}
