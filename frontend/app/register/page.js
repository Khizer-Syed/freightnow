'use client';
import { useEffect } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { useRouter } from 'next/navigation';
import st from '../login/page.module.css';
import SiteHeader from '@/components/site/SiteHeader';

export default function RegisterPage() {
  const { loginWithRedirect, isAuthenticated, isLoading } = useAuth0();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.push('/portal');
    } else if (!isLoading && !isAuthenticated) {
      loginWithRedirect({ authorizationParams: { screen_hint: 'signup' } });
    }
  }, [isLoading, isAuthenticated, loginWithRedirect, router]);

  return (
    <div className={st.page}>
      <SiteHeader minimal />
      <div className={st.screen} role="status">
        <div className={st.panel}>
          <span className={st.spinner} aria-hidden="true" />
          <h1 className={st.title}>Opening account sign-up…</h1>
          <p className={st.text}>Create your free IFF account on our secure sign-up page, then come straight back to compare live rates.</p>
        </div>
      </div>
    </div>
  );
}
