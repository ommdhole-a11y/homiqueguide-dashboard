import { useEffect } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/ui';
import { siteReturn, takeNext, rememberNext } from '../lib/returnTo';

// Google sends people back here after the API has set the session cookie.
export default function GoogleReturn() {
  const [params] = useSearchParams();
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const error = params.get('error');

  useEffect(() => {
    if (error) return;
    const next = takeNext();
    refresh().then((account) => {
      // No mobile number yet: the dashboard asks for it first, then goes on to `next`.
      if (account && !account.phone) {
        rememberNext(next);
        navigate('/', { replace: true });
        return;
      }
      const site = !params.get('new') && siteReturn(next);
      if (site) window.location.replace(site);
      else navigate(params.get('new') ? '/?welcome=1' : '/', { replace: true });
    });
  }, [error, params, refresh, navigate]);

  if (error) return <Navigate to={`/login?error=${encodeURIComponent(error)}`} replace />;
  return (
    <div className="flex min-h-screen items-center justify-center gap-3 text-muted">
      <Spinner className="h-5 w-5" /> Signing you in…
    </div>
  );
}
