import {
  auth,
  PASSWORD_RECOVERY,
  type Level,
  type Role,
} from '@/services/auth.service';
import { isEmail, passwordScore } from '@/utils/validators';
import { qs, qsa } from '@/utils/qs';

/*
 * Спливаюче вікно реєстрації / входу, відновлення пароля і нового пароля.
 * Відправка йде через services/auth.service.ts (Supabase).
 */

export type AuthTab = 'signup' | 'login' | 'forgot' | 'newpass';
const TABS: AuthTab[] = ['signup', 'login', 'forgot', 'newpass'];
const asTab = (v: string | undefined | null): AuthTab =>
  TABS.includes(v as AuthTab) ? (v as AuthTab) : 'signup';

const STRENGTH_LABELS = [
  'Надійність пароля',
  'Слабкий',
  'Так собі',
  'Добрий',
  'Надійний',
] as const;
const MESSAGES = {
  name: "Вкажіть ім'я",
  email: 'Перевірте email: має бути на кшталт name@example.com',
  password: 'Пароль має містити щонайменше 8 символів',
  terms: 'Потрібна ваша згода, щоб створити акаунт',
} as const;

let dialog: HTMLDialogElement | null = null;

function validateInput(input: HTMLInputElement): boolean {
  const field = input.closest<HTMLElement>('.field');
  const value = input.value.trim();
  let msg = '';
  if (input.type === 'email' && !isEmail(value)) msg = MESSAGES.email;
  else if (input.name === 'password' && value.length < 8)
    msg = MESSAGES.password;
  else if (input.name === 'name' && !value) msg = MESSAGES.name;

  field?.classList.toggle('is-invalid', Boolean(msg));
  field?.classList.toggle('is-valid', !msg);
  const err = field?.querySelector('.field__error');
  if (err) err.textContent = msg;
  input.setAttribute('aria-invalid', String(Boolean(msg)));
  return !msg;
}

function showTab(tab: AuthTab): void {
  if (!dialog) return;
  // вкладки «Реєстрація / Вхід» — лише для цих двох форм
  dialog.querySelector<HTMLElement>('.auth-tabs')!.hidden =
    tab !== 'signup' && tab !== 'login';
  dialog.querySelector<HTMLElement>('#auth-done')!.hidden = true;
  dialog.querySelectorAll<HTMLElement>('form.auth-panel').forEach((form) => {
    form.hidden = form.id !== `auth-${tab}`;
  });
  dialog.querySelectorAll<HTMLButtonElement>('[role="tab"]').forEach((t) => {
    t.setAttribute(
      'aria-selected',
      String(t.getAttribute('aria-controls') === `auth-${tab}`),
    );
  });
}

export function openAuth(tab: AuthTab = 'signup'): void {
  if (!dialog) return;
  showTab(tab);
  if (!dialog.open) dialog.showModal();
  document.body.classList.add('has-modal');
  dialog
    .querySelector<HTMLInputElement>(
      `#auth-${tab} input:not([type="radio"]):not([type="checkbox"])`,
    )
    ?.focus();
}

export function closeAuth(): void {
  dialog?.close();
}

function showDone(title: string, text: string, toQuizzes = true): void {
  const d = dialog!;
  const done = qs('#auth-done', d)!;
  qs('[data-done-title]', done)!.textContent = title;
  qs('[data-done-text]', done)!.textContent = text;
  qs<HTMLElement>('.auth-done__actions .btn--green', done)!.hidden = !toQuizzes;
  qsa('form.auth-panel, .auth-tabs', d).forEach((el) => (el.hidden = true));
  done.hidden = false;
}

async function submitAuth(form: HTMLFormElement): Promise<void> {
  const data = new FormData(form);
  const str = (k: string) => String(data.get(k) ?? '').trim();
  const submit = qs<HTMLButtonElement>('[type="submit"]', form)!;
  submit.disabled = true;
  const showError = (msg: string) => {
    const err = qsa('.field__error', form).at(-1);
    if (err) err.textContent = msg;
  };

  try {
    if (form.id === 'auth-forgot') {
      const r = await auth.resetPassword(str('email'));
      if (r.error) return showError(r.error);
      return showDone(
        'Перевірте пошту',
        `Якщо акаунт з адресою ${str('email')} існує, ми надіслали на неї посилання для нового пароля.`,
        false,
      );
    }

    if (form.id === 'auth-newpass') {
      const r = await auth.updatePassword(str('password'));
      if (r.error) return showError(r.error);
      return showDone('Пароль змінено', 'Ви увійшли з новим паролем.');
    }

    const isLogin = form.id === 'auth-login';
    const result = isLogin
      ? await auth.signIn({
          email: str('email'),
          password: str('password'),
          remember: data.has('remember'),
        })
      : await auth.signUp({
          name: str('name'),
          email: str('email'),
          password: str('password'),
          role: str('role') as Role,
          level: str('level') as Level,
          newsletter: data.has('news'),
        });
    if (result.error) return showError(result.error);

    if (isLogin)
      showDone('Ви увійшли!', 'Продовжимо з того місця, де ви зупинились.');
    else if (result.needsConfirmation)
      showDone(
        'Майже готово!',
        `Ми надіслали лист на ${str('email')}. Перейдіть за посиланням у ньому, щоб підтвердити email, і акаунт запрацює. Прогрес, який ви вже маєте в цьому браузері, перенесеться в акаунт після першого входу.`,
      );
    else
      showDone(
        'Акаунт створено!',
        'Прогрес із цього браузера вже переноситься в акаунт.',
      );
  } finally {
    submit.disabled = false;
  }
}

function bindForm(form: HTMLFormElement): void {
  const inputs = Array.from(
    form.querySelectorAll<HTMLInputElement>('.field input[required]'),
  );

  inputs.forEach((input) => {
    input.addEventListener('blur', () => input.value && validateInput(input));
    input.addEventListener('input', () => {
      if (input.closest('.field')?.classList.contains('is-invalid'))
        validateInput(input);
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = inputs.map(validateInput).every(Boolean);

    const terms = form.querySelector<HTMLInputElement>('[name="terms"]');
    if (terms) {
      const err = form.querySelector('.field__error--terms');
      if (err) err.textContent = terms.checked ? '' : MESSAGES.terms;
      ok &&= terms.checked;
    }

    if (!ok) {
      form.querySelector<HTMLInputElement>('.is-invalid input')?.focus();
      return;
    }
    void submitAuth(form);
  });
}

export function initAuthModal(): void {
  dialog = document.querySelector<HTMLDialogElement>('#auth-modal');
  if (!dialog) return;
  const d = dialog;

  // кнопки відкриття в будь-якому місці сторінки
  document.addEventListener('click', (e) => {
    const trigger = (e.target as Element).closest<HTMLElement>(
      '[data-auth-open]',
    );
    if (!trigger) return;
    e.preventDefault();
    openAuth(asTab(trigger.dataset.authOpen));
  });

  d.querySelectorAll('[data-auth-close]').forEach((b) =>
    b.addEventListener('click', closeAuth),
  );
  d.addEventListener('close', () =>
    document.body.classList.remove('has-modal'),
  );
  // клік по затемненню закриває вікно
  d.addEventListener('click', (e) => {
    if (e.target === d) closeAuth();
  });

  d.querySelectorAll<HTMLButtonElement>('[role="tab"]').forEach((t) =>
    t.addEventListener('click', () =>
      showTab(
        t.getAttribute('aria-controls') === 'auth-login' ? 'login' : 'signup',
      ),
    ),
  );
  d.querySelectorAll<HTMLButtonElement>('[data-auth-tab]').forEach((b) =>
    b.addEventListener('click', () => showTab(asTab(b.dataset.authTab))),
  );

  // показати / сховати пароль
  d.querySelectorAll<HTMLButtonElement>('.field__eye').forEach((b) =>
    b.addEventListener('click', () => {
      const input = b.previousElementSibling as HTMLInputElement;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.setAttribute('aria-pressed', String(show));
      b.setAttribute('aria-label', show ? 'Сховати пароль' : 'Показати пароль');
    }),
  );

  // надійність пароля
  const pass = d.querySelector<HTMLInputElement>('#su-pass');
  const meter = d.querySelector<HTMLElement>('.strength');
  pass?.addEventListener('input', () => {
    if (!meter) return;
    const s = passwordScore(pass.value);
    meter.dataset.s = String(s);
    meter.querySelector('span')!.textContent = STRENGTH_LABELS[s];
  });

  qsa<HTMLFormElement>('form.auth-panel', d).forEach(bindForm);
  qsa<HTMLButtonElement>('[data-google]', d).forEach((b) =>
    b.addEventListener('click', async () => {
      const form = b.closest('form')!;
      const err = qs('[data-google-error]', form);
      let acceptTerms = false;
      if (b.dataset.google === 'signup') {
        // і для Google потрібна згода з умовами
        const terms = qs<HTMLInputElement>('[name="terms"]', form)!;
        const termsErr = qs('.field__error--terms', form);
        if (termsErr)
          termsErr.textContent = terms.checked ? '' : MESSAGES.terms;
        if (!terms.checked) {
          terms.focus();
          return;
        }
        acceptTerms = true;
      }
      b.disabled = true;
      const r = await auth.signInWithGoogle(acceptTerms);
      // при успіху браузер уже переходить на сторінку Google
      b.disabled = false;
      if (err) err.textContent = r.error ?? '';
    }),
  );

  // посилання з листа «Відновити пароль»: Supabase уже впустив людину — просимо новий пароль
  window.addEventListener(PASSWORD_RECOVERY, () => openAuth('newpass'));

  // посилання виду /#login або /quizzes/#signup відкривають вікно одразу
  const hash = location.hash.slice(1);
  if (hash === 'login' || hash === 'signup') openAuth(hash);

  // посилання з листа застаріло або вже використане
  const params = new URLSearchParams(
    hash.includes('error') ? hash : location.search,
  );
  if (params.get('error_description')) {
    const expired = params.get('error_code') === 'otp_expired';
    history.replaceState(history.state, '', location.pathname);
    openAuth('login');
    const err = qsa('#auth-login .field__error', d).at(-1);
    if (err)
      err.textContent = expired
        ? 'Посилання з листа застаріло або вже використане. Увійдіть або попросіть новий лист через «Забули пароль?»'
        : 'Не вдалося увійти. Спробуйте ще раз';
  }
}
