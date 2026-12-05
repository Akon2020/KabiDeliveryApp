// @vitest-environment jsdom
import type { Product } from '@/domain';
import { cart, cartByShop, cartCount, cartTotal } from './cart';

const product = (id: string, partnerId: string, stock: number, price = 1000): Product =>
  ({
    id,
    partnerId,
    name: `Article ${id}`,
    price: { amount: price, currency: 'CDF' },
    stock,
    madeToOrder: false,
  }) as Product;

const read = () =>
  (
    JSON.parse(window.localStorage.getItem('kabi_cart_v1') ?? '{}') as {
      state: { items: { productId: string; quantity: number }[]; cityId: string | null };
    }
  ).state;

describe('panier web', () => {
  beforeEach(() => cart.clear());

  it('limite la quantité au stock réellement disponible', () => {
    cart.setQuantity(product('p1', 'prt_a', 3), 'Commerce A', 'kinshasa', 10);
    expect(read().items[0]?.quantity).toBe(3);
  });

  it('regroupe les articles par commerce et calcule le total', () => {
    cart.setQuantity(product('p1', 'prt_a', 5, 2000), 'Commerce A', 'kinshasa', 2);
    cart.setQuantity(product('p2', 'prt_b', 5, 1500), 'Commerce B', 'kinshasa', 1);
    const { items } = read() as unknown as { items: Parameters<typeof cartTotal>[0] };
    expect(cartCount(items)).toBe(3);
    expect(cartTotal(items)).toBe(5500);
    expect(cartByShop(items).map((s) => s.name)).toEqual(['Commerce A', 'Commerce B']);
  });

  it('recommence le panier quand la ville change', () => {
    cart.setQuantity(product('p1', 'prt_a', 5), 'Commerce A', 'kinshasa', 1);
    cart.setQuantity(product('p9', 'prt_z', 5), 'Commerce Z', 'goma', 1);
    expect(read().items.map((i) => i.productId)).toEqual(['p9']);
    expect(read().cityId).toBe('goma');
  });

  it('retire un article mis à zéro et vide la ville du panier', () => {
    cart.setQuantity(product('p1', 'prt_a', 5), 'Commerce A', 'kinshasa', 2);
    cart.change('p1', 0);
    expect(read().items).toEqual([]);
    expect(read().cityId).toBeNull();
  });
});
