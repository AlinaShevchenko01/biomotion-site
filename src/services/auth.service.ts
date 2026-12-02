/**
 * Акаунти: реєстрація і вхід (email + пароль або Google), вихід, відновлення пароля, видалення акаунта.
 * Працює на Supabase Auth; якщо Supabase не налаштовано (немає VITE_SUPABASE_URL), — заглушка mockAuth,
 * і сайт працює як раніше, з прогресом лише в браузері.
 *
 * Прогрес після входу (див. також storage/):
 *  - перший вхід на цьому пристрої: усе, що людина встигла пройти без акаунта, відправляється в акаунт
 *    (записи й так лежать у «вихідних»), а з акаунта приходить прогрес з інших пристроїв;
 *  - якщо в браузері лишився прогрес ІНШОГО акаунта, він стирається перед входом (він збережений у тому акаунті);
 *  - при виході спершу відправляються невідправлені зміни, потім локальна копія стирається.
 */
import type {
  Session,
  SupabaseClient,
  User as SbUser,
} from '@supabase/supabase-js';
import { allStores } from '@/storage/stores';
import { setRemote } from '@/storage/remote';
import { syncNow } from '@/storage/sync';
import { supabaseRemote } from '@/storage/supabase-remote';
import { storage } from '@/utils/storage';
import {
  AUTH_KEY,
  getSupabase,
  hasAuthTrace,
  returnUrl,
  setRemember,
  supabaseEnabled,
} from './supabase';

export type Role = 'coach' | 'instructor' | 'student' | 'self';
export type Level = 'b' | 'm' | 'a';

export interface SignUpData {
  name: string;
  email: string;
  password: string;
  role: Role;
  level: Level;
  newsletter: boolean;
}

export interface SignInData {
  email: string;
  password: string;
  remember: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role?: Role;
  level?: Level;
}

export interface AuthResult {
  user: User | null;
  /** Текст помилки для показу користувачу */
  error?: string;
  /** true — потрібно підтвердити email */
  needsConfirmation?: boolean;
}

export interface AuthService {
  /** false — акаунтів поки немає (Supabase не налаштовано) */
  readonly enabled: boolean;
  signUp(data: SignUpData): Promise<AuthResult>;
  signIn(data: SignInData): Promise<AuthResult>;
  /** acceptTerms — людина поставила галочку згоди (кнопка Google у формі реєстрації) */
  signInWithGoogle(acceptTerms?: boolean): Promise<{ error?: string }>;
  signOut(): Promise<void>;
  getUser(): Promise<User | null>;
  /** Лист з посиланням для нового пароля */
  resetPassword(email: string): Promise<{ error?: string }>;
  /** Новий пароль (після переходу за посиланням з листа) */
  updatePassword(password: string): Promise<{ error?: string }>;
  /** Видалити акаунт разом з усім прогресом на сервері */
  deleteAccount(): Promise<{ error?: string }>;
}

/* ---------- Стан входу для сторінок ---------- */

/** Подія: користувач увійшов, вийшов або змінився. detail — User | null */
export const AUTH_CHANGED = 'bm:auth-changed';
/** Подія: людина прийшла за посиланням «Відновити пароль» — треба показати форму нового пароля */
export const PASSWORD_RECOVERY = 'bm:password-recovery';

let currentUser: User | null = null;
export const currentAccount = () => currentUser;

function announce(user: User | null): void {
  currentUser = user;
  if (user) document.documentElement.dataset.auth = 'in';
  else delete document.documentElement.dataset.auth;
  window.dispatchEvent(new CustomEvent(AUTH_CHANGED, { detail: user }));
}

/* ---------- Прогрес і акаунт ---------- */

/** Чий прогрес лежить у цьому браузері: id акаунта; немає ключа — прогрес гостя */
const OWNER_KEY = 'bm-progress-owner';
/** Людина погодилась з умовами перед входом через Google — записати це в профіль після повернення */
const TERMS_KEY = 'bm-terms-pending';

function clearLocalProgress(): void {
  allStores.forEach((s) => s.clear());
}

function attachProgress(db: SupabaseClient, userId: string): void {
  const owner = storage.get(OWNER_KEY);
  if (owner && owner !== userId) clearLocalProgress();
  storage.set(OWNER_KEY, userId);
  setRemote(supabaseRemote(db, userId));
}

async function detachProgress(): Promise<void> {
  // спершу дослати невідправлене, щоб нічого не загубилось
  await syncNow();
  setRemote(null);
  clearLocalProgress();
  storage.remove(OWNER_KEY);
}

/* ---------- Supabase ---------- */

const ERRORS: [RegExp, string][] = [
  [/invalid login credentials/i, 'Невірний email або пароль'],
  [
    /email not confirmed/i,
    'Спершу підтвердьте email: перейдіть за посиланням у листі',
  ],
  [
    /already registered|already exists/i,
    'Акаунт з цим email уже є. Увійдіть або відновіть пароль',
  ],
  [/password should be at least/i, 'Пароль закороткий: щонайменше 8 символів'],
  [
    /weak|pwned|leaked/i,
    'Цей пароль ненадійний або вже трапився у витоках. Оберіть інший',
  ],
  [
    /rate limit|too many|security purposes/i,
    'Забагато спроб. Зачекайте хвилину і спробуйте ще раз',
  ],
  [/invalid email|unable to validate email/i, 'Перевірте email'],
  [
    /same password|different from the old/i,
    'Новий пароль має відрізнятися від старого',
  ],
  [
    /failed to fetch|network/i,
    'Немає з’єднання з сервером. Перевірте інтернет',
  ],
];

function message(err: unknown): string {
  const text = err instanceof Error ? err.message : String(err ?? '');
  return (
    ERRORS.find(([re]) => re.test(text))?.[1] ??
    'Щось пішло не так. Спробуйте ще раз трохи пізніше'
  );
}

async function toUser(db: SupabaseClient, u: SbUser): Promise<User> {
  const { data } = await db
    .from('profiles')
    .select('name, role, level')
    .eq('id', u.id)
    .maybeSingle();
  const meta = u.user_metadata ?? {};
  return {
    id: u.id,
    email: u.email ?? '',
    name: data?.name || meta.name || meta.full_name || '',
    role: data?.role ?? undefined,
    level: data?.level ?? undefined,
  };
}

let started: Promise<void> | null = null;

/** Підключити стан входу: слухати Supabase і тримати прогрес прив’язаним до акаунта */
function startSession(): Promise<void> {
  started ??= (async () => {
    const db = await getSupabase();
    let activeId: string | null = null;

    const apply = async (session: Session | null) => {
      const u = session?.user ?? null;
      if (u && u.id !== activeId) {
        activeId = u.id;
        attachProgress(db, u.id);
        if (storage.get(TERMS_KEY)) {
          storage.remove(TERMS_KEY);
          void db
            .from('profiles')
            .update({ terms_accepted_at: new Date().toISOString() })
            .eq('id', u.id)
            .is('terms_accepted_at', null);
        }
        announce(await toUser(db, u));
      } else if (!u && activeId) {
        // вихід в іншій вкладці або сесія закінчилась: прогрес лишається, але більше не синхронізується
        activeId = null;
        setRemote(null);
        announce(null);
      } else if (!u) {
        announce(null);
      }
    };

    db.auth.onAuthStateChange((event, session) => {
      // обробник не має чекати на запити до бази (так радить Supabase), тому — у наступному такті
      setTimeout(() => {
        if (event === 'PASSWORD_RECOVERY')
          window.dispatchEvent(new CustomEvent(PASSWORD_RECOVERY));
        void apply(session);
      });
    });
    const { data } = await db.auth.getSession();
    await apply(data.session);
    // прибрати з адреси службові параметри після повернення з Google чи з листа
    if (
      location.search.includes('code=') ||
      location.hash.includes('access_token')
    )
      history.replaceState(history.state, '', returnUrl());
  })();
  return started;
}

const supabaseAuth: AuthService = {
  enabled: true,

  async signUp(d) {
    try {
      const db = await getSupabase();
      void startSession();
      const { data, error } = await db.auth.signUp({
        email: d.email,
        password: d.password,
        options: {
          emailRedirectTo: returnUrl(),
          data: {
            name: d.name,
            role: d.role,
            level: d.level,
            newsletter: d.newsletter,
            terms_accepted_at: new Date().toISOString(),
          },
        },
      });
      if (error) return { user: null, error: message(error) };
      // Supabase не каже прямо, що email зайнятий (щоб не можна було перебирати адреси),
      // але тоді в акаунта немає жодного способу входу
      if (data.user && !data.user.identities?.length)
        return {
          user: null,
          error: 'Акаунт з цим email уже є. Увійдіть або відновіть пароль',
        };
      const user = data.user ? await toUser(db, data.user) : null;
      return { user, needsConfirmation: !data.session };
    } catch (err) {
      return { user: null, error: message(err) };
    }
  },

  async signIn(d) {
    try {
      setRemember(d.remember);
      const db = await getSupabase();
      void startSession();
      const { data, error } = await db.auth.signInWithPassword({
        email: d.email,
        password: d.password,
      });
      if (error) return { user: null, error: message(error) };
      return { user: await toUser(db, data.user) };
    } catch (err) {
      return { user: null, error: message(err) };
    }
  },

  async signInWithGoogle(acceptTerms) {
    try {
      setRemember(true);
      if (acceptTerms) storage.set(TERMS_KEY, '1');
      const db = await getSupabase();
      const { error } = await db.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: returnUrl() },
      });
      return error ? { error: message(error) } : {};
    } catch (err) {
      return { error: message(err) };
    }
  },

  async signOut() {
    const db = await getSupabase();
    await detachProgress();
    await db.auth.signOut({ scope: 'local' });
    announce(null);
  },

  async getUser() {
    if (!hasAuthTrace()) return null;
    await startSession();
    return currentUser;
  },

  async resetPassword(email) {
    try {
      const db = await getSupabase();
      const { error } = await db.auth.resetPasswordForEmail(email, {
        redirectTo: returnUrl(),
      });
      return error ? { error: message(error) } : {};
    } catch (err) {
      return { error: message(err) };
    }
  },

  async updatePassword(password) {
    try {
      const db = await getSupabase();
      const { error } = await db.auth.updateUser({ password });
      return error ? { error: message(error) } : {};
    } catch (err) {
      return { error: message(err) };
    }
  },

  async deleteAccount() {
    try {
      const db = await getSupabase();
      const { error } = await db.rpc('delete_my_account');
      if (error) return { error: message(error) };
      setRemote(null);
      clearLocalProgress();
      storage.remove(OWNER_KEY);
      await db.auth.signOut({ scope: 'local' });
      announce(null);
      return {};
    } catch (err) {
      return { error: message(err) };
    }
  },
};

/* ---------- Заглушка, поки Supabase не налаштовано ---------- */

const OFF = 'Вхід запрацює після підключення сервера';

const mockAuth: AuthService = {
  enabled: false,
  async signUp() {
    return { user: null, error: OFF };
  },
  async signIn() {
    return { user: null, error: OFF };
  },
  async signInWithGoogle() {
    return { error: OFF };
  },
  async signOut() {},
  async getUser() {
    return null;
  },
  async resetPassword() {
    return { error: OFF };
  },
  async updatePassword() {
    return { error: OFF };
  },
  async deleteAccount() {
    return { error: OFF };
  },
};

export const auth: AuthService = supabaseEnabled ? supabaseAuth : mockAuth;

/** Викликається на кожній сторінці (core/layout.ts): відновити вхід, якщо людина вже входила */
export function initAuth(): void {
  if (!supabaseEnabled) {
    announce(null);
    return;
  }
  if (hasAuthTrace()) void startSession().catch(() => announce(null));
  else announce(null);
}

export { AUTH_KEY };
