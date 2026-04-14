const API_BASE = '/api';

interface RequestOptions {
  method?: string;
  body?: any;
  headers?: Record<string, string>;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, headers = {} } = options;

    const config: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      credentials: 'include',
    };

    if (body) {
      config.body = JSON.stringify(body);
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, config);

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || 'Request failed');
    }

    return response.json();
  }

  // Auth
  async register(email: string, password: string, name?: string) {
    return this.request('/auth/register', {
      method: 'POST',
      body: { email, password, name },
    });
  }

  async login(email: string, password: string) {
    return this.request('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
  }

  async logout() {
    return this.request('/auth/logout', { method: 'POST' });
  }

  async getMe() {
    return this.request('/auth/me');
  }

  // Products
  async getProducts(params?: { page?: number; limit?: number; category?: string; q?: string }) {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.category) searchParams.set('category', params.category);
    if (params?.q) searchParams.set('q', params.q);

    const query = searchParams.toString();
    return this.request(`/products${query ? `?${query}` : ''}`);
  }

  async getProduct(id: string) {
    return this.request(`/products/${id}`);
  }

  // Cart
  async getCart() {
    return this.request('/cart');
  }

  async addToCart(productId: string, quantity: number = 1) {
    return this.request('/cart/items', {
      method: 'POST',
      body: { productId, quantity },
    });
  }

  async updateCartItem(productId: string, quantity: number) {
    return this.request(`/cart/items/${productId}`, {
      method: 'PUT',
      body: { quantity },
    });
  }

  async removeFromCart(productId: string) {
    return this.request(`/cart/items/${productId}`, { method: 'DELETE' });
  }

  async clearCart() {
    return this.request('/cart', { method: 'DELETE' });
  }

  // Checkout
  async createOrder(items: any[], shipping: any) {
    return this.request('/checkout/create-order', {
      method: 'POST',
      body: { items, shipping },
    });
  }

  async verifyOrder(paymentData: any) {
    return this.request('/checkout/verify', {
      method: 'POST',
      body: paymentData,
    });
  }

  // Orders
  async getOrders() {
    return this.request('/orders');
  }

  async getOrder(id: string) {
    return this.request(`/orders/${id}`);
  }

  // Admin
  async adminGetProducts() {
    return this.request('/admin/products');
  }

  async adminCreateProduct(product: any) {
    return this.request('/admin/products', {
      method: 'POST',
      body: product,
    });
  }

  async adminUpdateProduct(id: string, product: any) {
    return this.request(`/admin/products/${id}`, {
      method: 'PUT',
      body: product,
    });
  }

  async adminDeleteProduct(id: string) {
    return this.request(`/admin/products/${id}`, { method: 'DELETE' });
  }

  async adminGetOrders(params?: { page?: number; status?: string }) {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.status) searchParams.set('status', params.status);

    const query = searchParams.toString();
    return this.request(`/admin/orders${query ? `?${query}` : ''}`);
  }

  async adminUpdateOrderStatus(id: string, status: string) {
    return this.request(`/admin/orders/${id}/status`, {
      method: 'PUT',
      body: { status },
    });
  }

  async adminUploadFile(file: File) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${this.baseUrl}/admin/upload`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });

    return response.json();
  }
}

export const api = new ApiClient();
export default api;