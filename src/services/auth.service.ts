/**
 * Шар роботи з акаунтами. Інтерфейс уже такий, як буде із Supabase:
 * коли підключатимемо бекенд, достатньо написати supabaseAuth з тими ж методами
 * і замінити експорт `auth` нижче. Решта коду (вікно реєстрації) не зміниться.
 */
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
  signUp(data: SignUpData): Promise<AuthResult>;
  signIn(data: SignInData): Promise<AuthResult>;
  signInWithGoogle(): Promise<void>;
  signOut(): Promise<void>;
  getUser(): Promise<User | null>;
}

/** Тимчасова заглушка: нічого не надсилає, лише імітує відповідь сервера. */
const mockAuth: AuthService = {
  async signUp(data) {
    return {
      user: {
        id: 'demo',
        name: data.name,
        email: data.email,
        role: data.role,
        level: data.level,
      },
      needsConfirmation: true,
    };
  },
  async signIn(data) {
    return { user: { id: 'demo', name: '', email: data.email } };
  },
  async signInWithGoogle() {
    console.info(
      '[auth] Вхід через Google з’явиться після підключення Supabase',
    );
  },
  async signOut() {},
  async getUser() {
    return null;
  },
};

// Після підключення Supabase: у signIn / getUser викличте setRemote(supabaseRemote) з '@/storage/remote',
// у signOut — setRemote(null). Тоді прогрес із браузера сам переїде в акаунт і синхронізуватиметься.
export const auth: AuthService = mockAuth;
