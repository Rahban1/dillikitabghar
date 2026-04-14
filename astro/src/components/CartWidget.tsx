import { useState, useEffect, useCallback } from 'react';
import api from '../lib/api';

interface CartItem {
  productId: string;
  title: string;
  price: number;
  imageUrl: string;
  quantity: number;
}

interface CartResponse {
  items: CartItem[];
  total: number;
}

export default function CartWidget() {
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  const fetchCart = useCallback(async () => {
    try {
      const data = await api.getCart() as CartResponse;
      setCart(data);
    } catch (err) {
      console.error('Failed to fetch cart:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  async function handleUpdateQuantity(productId: string, quantity: number) {
    if (quantity < 1) return;

    setUpdating(productId);
    try {
      const data = await api.updateCartItem(productId, quantity) as CartResponse;
      setCart(data);
    } catch (err) {
      console.error('Failed to update cart:', err);
    } finally {
      setUpdating(null);
    }
  }

  async function handleRemove(productId: string) {
    setUpdating(productId);
    try {
      const data = await api.removeFromCart(productId) as CartResponse;
      setCart(data);
    } catch (err) {
      console.error('Failed to remove from cart:', err);
    } finally {
      setUpdating(null);
    }
  }

  if (loading) {
    return (
      <div className="p-4">
        <div className="animate-pulse space-y-4">
          <div className="h-20 bg-gray-200 rounded"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="p-6 text-center">
        <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
        <p className="text-gray-500">Your cart is empty</p>
        <a href="/shop" className="text-primary-600 hover:text-primary-700 font-medium mt-2 inline-block">
          Browse our books
        </a>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="space-y-4">
        {cart.items.map((item) => (
          <div key={item.productId} className="flex gap-4">
            <img
              src={item.imageUrl || '/placeholder.jpg'}
              alt={item.title}
              className="w-20 h-24 object-cover rounded"
            />
            <div className="flex-1">
              <h3 className="font-medium text-gray-900 line-clamp-2">{item.title}</h3>
              <p className="text-gray-600 mt-1">₹{item.price.toLocaleString('en-IN')}</p>

              <div className="flex items-center gap-2 mt-2">
                <button
                  onClick={() => handleUpdateQuantity(item.productId, item.quantity - 1)}
                  disabled={updating === item.productId}
                  className="w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded flex items-center justify-center disabled:opacity-50"
                >
                  -
                </button>
                <span className="w-8 text-center">{item.quantity}</span>
                <button
                  onClick={() => handleUpdateQuantity(item.productId, item.quantity + 1)}
                  disabled={updating === item.productId}
                  className="w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded flex items-center justify-center disabled:opacity-50"
                >
                  +
                </button>
                <button
                  onClick={() => handleRemove(item.productId)}
                  disabled={updating === item.productId}
                  className="ml-auto text-red-500 hover:text-red-700 disabled:opacity-50"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 pt-4 border-t">
        <div className="flex justify-between items-center mb-4">
          <span className="font-medium">Total:</span>
          <span className="text-xl font-bold">₹{cart.total.toLocaleString('en-IN')}</span>
        </div>
        <a href="/checkout" className="btn-primary w-full text-center block">
          Proceed to Checkout
        </a>
      </div>
    </div>
  );
}