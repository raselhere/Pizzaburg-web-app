const ADMIN_TOKEN_KEY = 'pb_admin_token_cache';
const CUSTOMER_TOKEN_KEY = 'pb_customer_token_cache';

export function getStoredToken() {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
    else localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getStoredCustomerToken() {
  try {
    return localStorage.getItem(CUSTOMER_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredCustomerToken(token) {
  try {
    if (token) localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
    else localStorage.removeItem(CUSTOMER_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request(url, options = {}) {
  const adminToken = getStoredToken();
  const customerToken = getStoredCustomerToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
    ...(customerToken ? { 'X-Customer-Token': customerToken } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  // Public
  getStore: () => request('/api/store'),
  validatePromo: (code, subtotal) =>
    request('/api/promos/validate', {
      method: 'POST',
      body: JSON.stringify({ code, subtotal })
    }),
  placeOrder: (payload) =>
    request('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  trackOrder: (code) => request(`/api/orders/track/${encodeURIComponent(code)}`),

  // Unified Auth & Customer Accounts
  authMe: () => request('/api/auth/me'),
  authLogin: async (identifier, password) => {
    const data = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password })
    });
    if (data.role === 'admin' && data.token) {
      setStoredToken(data.token);
    } else if (data.role === 'customer' && data.token) {
      setStoredCustomerToken(data.token);
    }
    return data;
  },
  authRegister: async (payload) => {
    const data = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    if (data.token) setStoredCustomerToken(data.token);
    return data;
  },
  authLogout: async () => {
    try {
      await request('/api/auth/logout', { method: 'POST' });
    } finally {
      setStoredToken('');
      setStoredCustomerToken('');
    }
  },
  getCustomerOrders: () => request('/api/customer/orders'),
  updateCustomerProfile: (payload) =>
    request('/api/customer/profile', {
      method: 'PUT',
      body: JSON.stringify(payload)
    }),

  // Admin Auth
  adminMe: () => request('/api/admin/me'),
  adminLogin: async (email, password) => {
    const data = await request('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (data.token) setStoredToken(data.token);
    return data;
  },
  adminLogout: async () => {
    try {
      await request('/api/admin/logout', { method: 'POST' });
    } finally {
      setStoredToken('');
    }
  },
  changeAdminPassword: (currentPassword, newPassword) =>
    request('/api/admin/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    }),

  // Admin CRUD
  getAdminOverview: () => request('/api/admin/overview'),
  getAdminProducts: () => request('/api/admin/products'),
  createProduct: (payload) =>
    request('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) }),
  updateProduct: (id, payload) =>
    request(`/api/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  toggleProduct: (id, field) =>
    request(`/api/admin/products/${id}/toggle`, {
      method: 'PATCH',
      body: JSON.stringify({ field })
    }),
  deleteProduct: (id) => request(`/api/admin/products/${id}`, { method: 'DELETE' }),
  uploadProductImage: (file) => {
    const fd = new FormData();
    fd.append('image', file);
    return request('/api/admin/upload', { method: 'POST', body: fd });
  },

  getAdminCategories: () => request('/api/admin/categories'),
  createCategory: (payload) =>
    request('/api/admin/categories', { method: 'POST', body: JSON.stringify(payload) }),
  updateCategory: (id, payload) =>
    request(`/api/admin/categories/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCategory: (id) => request(`/api/admin/categories/${id}`, { method: 'DELETE' }),

  getAdminOrders: () => request('/api/admin/orders'),
  updateOrderStatus: (id, status) =>
    request(`/api/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }),

  getAdminPromos: () => request('/api/admin/promos'),
  createPromo: (payload) =>
    request('/api/admin/promos', { method: 'POST', body: JSON.stringify(payload) }),
  updatePromo: (id, payload) =>
    request(`/api/admin/promos/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deletePromo: (id) => request(`/api/admin/promos/${id}`, { method: 'DELETE' }),

  getAdminSettings: () => request('/api/admin/settings'),
  updateAdminSettings: (payload) =>
    request('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) })
};
