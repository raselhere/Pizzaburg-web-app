import React, { useState, useEffect, useCallback } from 'react';
import { api, setStoredToken, setStoredCustomerToken } from './api';
import Storefront from './components/Storefront';
import AdminLogin from './components/admin/AdminLogin';
import AdminPanel from './components/admin/AdminPanel';

const CART_STORAGE_KEY = 'pizzaburg_cart_v1';

function readInitialRoute() {
  return window.location.pathname.startsWith('/admin') ? 'admin' : 'store';
}

function readStoredCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [route, setRoute] = useState(readInitialRoute);
  const [storeData, setStoreData] = useState(null);
  const [storeLoading, setStoreLoading] = useState(true);
  const [cart, setCart] = useState(readStoredCart);
  const [admin, setAdmin] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const fetchStore = useCallback(async () => {
    try {
      const data = await api.getStore();
      setStoreData(data);
    } catch (err) {
      console.error('Failed to load store data:', err);
    } finally {
      setStoreLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStore();
  }, [fetchStore]);

  useEffect(() => {
    api
      .authMe()
      .then((res) => {
        if (res.role === 'admin') {
          setAdmin(res.user);
          setCustomer(null);
        } else if (res.role === 'customer') {
          setCustomer(res.user);
          setAdmin(null);
        }
      })
      .catch(() => {
        setAdmin(null);
        setCustomer(null);
      })
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    const onPopState = () => setRoute(readInitialRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function navigate(target) {
    const nextPath = target === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleAddToCart(newItem) {
    const newAddonKey = (newItem.addons || [])
      .map((a) => a.name)
      .sort()
      .join('|');

    setCart((prev) => {
      const matchIdx = prev.findIndex((item) => {
        const addonKey = (item.addons || [])
          .map((a) => a.name)
          .sort()
          .join('|');
        return (
          item.productId === newItem.productId &&
          item.variant === newItem.variant &&
          addonKey === newAddonKey
        );
      });

      if (matchIdx > -1) {
        return prev.map((item, i) =>
          i === matchIdx ? { ...item, quantity: item.quantity + newItem.quantity } : item
        );
      }
      return [...prev, newItem];
    });
  }

  function handleUpdateCartQty(idx, qty) {
    if (qty <= 0) {
      handleRemoveCartItem(idx);
      return;
    }
    setCart((prev) => prev.map((item, i) => (i === idx ? { ...item, quantity: qty } : item)));
  }

  function handleRemoveCartItem(idx) {
    setCart((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleAuthSuccess(res) {
    if (res.role === 'admin') {
      setAdmin(res.user);
      setCustomer(null);
      setStoredCustomerToken('');
      navigate('admin');
    } else if (res.role === 'customer') {
      setCustomer(res.user);
      setAdmin(null);
      setStoredToken('');
    }
  }

  async function handleAdminLogout() {
    await api.authLogout();
    setStoredToken('');
    setStoredCustomerToken('');
    setAdmin(null);
    setCustomer(null);
  }

  async function handleCustomerLogout() {
    await api.authLogout();
    setStoredCustomerToken('');
    setCustomer(null);
  }

  if (route === 'admin') {
    if (!authChecked) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#171211] text-sm font-semibold text-stone-300">
          Checking manager session...
        </div>
      );
    }

    if (!admin) {
      return (
        <AdminLogin
          onSuccess={(loggedInAdmin) => setAdmin(loggedInAdmin)}
          onBackToStore={() => navigate('store')}
        />
      );
    }

    return (
      <AdminPanel
        admin={admin}
        onLogout={handleAdminLogout}
        onBackToStore={() => {
          fetchStore();
          navigate('store');
        }}
        onStoreMutated={fetchStore}
      />
    );
  }

  return (
    <Storefront
      storeData={storeData}
      loading={storeLoading}
      cart={cart}
      customer={customer}
      admin={admin}
      onAddToCart={handleAddToCart}
      onUpdateCartQty={handleUpdateCartQty}
      onRemoveCartItem={handleRemoveCartItem}
      onClearCart={() => setCart([])}
      onAuthSuccess={handleAuthSuccess}
      onCustomerUpdated={(u) => setCustomer(u)}
      onCustomerLogout={handleCustomerLogout}
      onGoAdmin={() => navigate('admin')}
    />
  );
}
