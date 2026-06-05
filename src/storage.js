import { STORAGE_KEYS, demoAdmins, demoUsers } from "./data.js";

export const readStorage = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

export const writeStorage = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value));
};

export const initializeStorage = () => {
  if (!localStorage.getItem(STORAGE_KEYS.users)) {
    writeStorage(STORAGE_KEYS.users, demoUsers);
  }

  if (!localStorage.getItem(STORAGE_KEYS.admins)) {
    writeStorage(STORAGE_KEYS.admins, demoAdmins);
  }

  if (!localStorage.getItem(STORAGE_KEYS.orders)) {
    writeStorage(STORAGE_KEYS.orders, []);
  }
};

export const getSession = () => readStorage(STORAGE_KEYS.session, null);
export const setSession = (session) => writeStorage(STORAGE_KEYS.session, session);
export const clearSession = () => localStorage.removeItem(STORAGE_KEYS.session);

export const getOrders = () => readStorage(STORAGE_KEYS.orders, []);
export const saveOrders = (orders) => writeStorage(STORAGE_KEYS.orders, orders);

export const getUsers = () => readStorage(STORAGE_KEYS.users, demoUsers);
export const getAdmins = () => readStorage(STORAGE_KEYS.admins, demoAdmins);
