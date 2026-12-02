/**
 * Клієнт Supabase для браузера. Бібліотека (~50 КБ) вантажиться лише тоді, коли потрібна:
 * людина вже входила раніше, натиснула «Увійти» чи «Зареєструватися» або повернулась із Google чи з листа.
 * Гість, який просто читає сайт, її не завантажує.
 *
 * Адреса проєкту й anon-ключ — VITE_SUPABASE_URL і VITE_SUPABASE_ANON_KEY (файл .env локально,
 * змінні репозиторію в GitHub Actions). Ключ публічний за задумом: доступ обмежують правила RLS у базі.
 * Якщо змінних немає, сайт працює як раніше — без акаунтів (див. mockAuth в auth.service.ts).
 */
import type { SupabaseClient } from '@supabase/supabase-js';

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseEnabled = Boolean(URL && KEY);

/** Ключ сесії в сховищі браузера; його ж перевіряє скрипт у components/head/head.html */
export const AUTH_KEY = 'bm-auth';
/** '0' — «Не запам'ятовувати»: сесія живе лише до закриття вкладки */
const REMEMBER_KEY = 'bm-auth-remember';

const safe = <T>(fn: () => T, fallback: T): T => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

export function setRemember(remember: boolean): void {
  safe(() => localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0'), undefined);
}

/** Сесія — у localStorage або (без «Запам'ятати мене») у sessionStorage */
const authStorage = {
  getItem: (k: string) =>
    safe(() => localStorage.getItem(k) ?? sessionStorage.getItem(k), null),
  setItem(k: string, v: string) {
    safe(() => {
      const temp = localStorage.getItem(REMEMBER_KEY) === '0';
      (temp ? sessionStorage : localStorage).setItem(k, v);
      (temp ? localStorage : sessionStorage).removeItem(k);
    }, undefined);
  },
  removeItem(k: string) {
    safe(() => {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    }, undefined);
  },
};

/** Чи є підстави вантажити Supabase на цій сторінці без дії користувача */
export function hasAuthTrace(): boolean {
  if (!supabaseEnabled) return false;
  if (authStorage.getItem(AUTH_KEY)) return true;
  // повернення з Google або з листа (підтвердження email, відновлення пароля)
  const q = new URLSearchParams(location.search);
  return (
    q.has('code') ||
    q.has('error_description') ||
    /access_token=|error_description=/.test(location.hash)
  );
}

let client: Promise<SupabaseClient> | null = null;

export function getSupabase(): Promise<SupabaseClient> {
  if (!supabaseEnabled)
    return Promise.reject(new Error('Supabase не налаштовано'));
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(URL!, KEY!, {
      auth: {
        storageKey: AUTH_KEY,
        storage: authStorage,
        // implicit, а не pkce: посилання з листа відкривається й на іншому пристрої (лист — на телефоні, реєстрація — на комп’ютері)
        flowType: 'implicit',
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true,
      },
    }),
  );
  return client;
}

/** Адреса, куди повертатися з Google і з листів: поточна сторінка без службових параметрів */
export function returnUrl(): string {
  const u = new window.URL(location.href);
  u.hash = '';
  ['code', 'error', 'error_code', 'error_description'].forEach((p) =>
    u.searchParams.delete(p),
  );
  return u.toString();
}
