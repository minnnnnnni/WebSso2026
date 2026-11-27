import { useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { changeSession } from './content';
import type { Viewer } from './content';

export function loginLink(path: string) {
  return `/login?next=${encodeURIComponent(path)}`;
}

export function nextPage(search: string) {
  const value = new URLSearchParams(search).get('next');
  const next = value === '/' ? value : value?.replace(/\/$/, '') ?? '';
  return /^\/(?:prompts(?:\/[\d-]+)?|write(?:\/[a-z\d~-]+)?|posts\/[a-z\d-]+(?:\/edit)?|mypage|popular)?$/i.test(next) ? next : '/';
}

export function AccountForm({ signup, next, onSuccess }: {
  signup: boolean;
  next: string;
  onSuccess(): void;
}) {
  const [pending, setPending] = useState<'account' | 'demo' | null>(null);
  const submitting = useRef(false);
  const [error, setError] = useState('');
  const title = signup ? '회원가입' : '로그인';
  async function authenticate(values: Record<string, string | boolean>, mode: 'account' | 'demo') {
    if (submitting.current) return;
    submitting.current = true;
    setPending(mode);
    setError('');
    try {
      await changeSession(signup ? 'signup' : 'login', values);
      onSuccess();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : '다시 시도해 주세요.');
    } finally {
      submitting.current = false;
      setPending(null);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    void authenticate({
      username: String(values.get('username') ?? ''),
      password: String(values.get('password') ?? ''),
      displayName: String(values.get('displayName') ?? ''),
    }, 'account');
  }

  return <section className="account">
    <header className="page-title">
      <h1>{title}</h1>
      <p>{next.startsWith('/prompts') ? '지난 글감은 로그인 후 볼 수 있어요.' : 'WebSso 계정으로 글감 보관함과 마이페이지를 이용할 수 있어요.'}</p>
    </header>
    <form className="account-form" onSubmit={submit}>
      {signup && <label>닉네임<input name="displayName" autoComplete="nickname" maxLength={30} required /></label>}
      <label>아이디<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} pattern="[A-Za-z0-9_]{3,24}" maxLength={24} required aria-describedby={signup ? 'username-rule' : undefined} /></label>
      {signup && <p id="username-rule">영문, 숫자, 밑줄 3~24자</p>}
      <label>비밀번호<input name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={12} maxLength={128} required aria-describedby={signup ? 'password-rule' : undefined} /></label>
      {signup && <p id="password-rule">12자 이상</p>}
      {error && <p className="over-limit" role="alert">{error}</p>}
      <button className="button primary" type="submit" disabled={pending !== null}>{pending === 'account' ? '처리 중…' : title}</button>
      {!signup && <button className="button" type="button" disabled={pending !== null}
        onClick={() => void authenticate({ demo: true }, 'demo')}>{pending === 'demo' ? '데모 접속 중…' : '데모로 로그인'}</button>}
    </form>
    <p className="account-switch">{signup ? '이미 계정이 있나요?' : 'WebSso가 처음인가요?'}{' '}
      <a className="text-link" href={`/${signup ? 'login' : 'signup'}?next=${encodeURIComponent(next)}`}>{signup ? '로그인' : '회원가입'}</a>
    </p>
  </section>;
}

export function MyPage({ viewer, logoutPending, onLogout, children }: {
  viewer: Viewer;
  logoutPending: boolean;
  onLogout(): void;
  children: ReactNode;
}) {
  return <>
    <section className="account">
      <header className="page-title"><h1>마이페이지</h1><p>{viewer.displayName}님, 반가워요.</p></header>
      <dl className="account-details">
        <div><dt>닉네임</dt><dd>{viewer.displayName}</dd></div>
        <div><dt>아이디</dt><dd>{viewer.username}</dd></div>
      </dl>
      <div className="actions"><a className="text-link" href="/prompts">글감 보관함 →</a><button className="button" type="button" disabled={logoutPending} onClick={onLogout}>{logoutPending ? '로그아웃 중…' : '로그아웃'}</button></div>
    </section>
    {children}
  </>;
}
