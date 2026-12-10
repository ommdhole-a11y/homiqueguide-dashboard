import { useParams, useNavigate } from 'react-router-dom';
import { Building2, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { app } from '../../lib/api';
import { Card, Loading, useLoad, useAction } from '../../components/kit';
import { Alert, Spinner } from '../../components/ui';

export default function Invite() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { account, setAccount, logout } = useAuth();
  const { data, error, loading } = useLoad(() => app.get(`/invitations/${token}`).then((r) => r.data), [token]);
  const a = useAction();
  if (loading) return <Loading />;
  return (
    <div className="mx-auto max-w-lg">
      <Card>
        <div className="flex flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary"><Building2 className="h-7 w-7" /></span>
          {error ? (
            <><h1 className="mt-4 text-xl font-bold">Invitation not available</h1><p className="mt-2 text-sm text-muted">{error}</p></>
          ) : (
            <>
              <h1 className="mt-4 text-xl font-bold">Join {data.organization}</h1>
              <p className="mt-1 text-sm text-muted">You were invited as <strong>{data.role}</strong>.</p>
              {a.error && <div className="mt-4 w-full text-left"><Alert>{a.error}</Alert></div>}
              {data.matchesAccount ? (
                <button className="btn-primary mt-5" disabled={a.busy} onClick={async () => { const r = await a.run(() => app.post(`/invitations/${token}/accept`)); if (r) { setAccount(r.data); navigate('/team'); } }}>
                  {a.busy ? <Spinner /> : <Check className="h-4 w-4" />} Accept and join
                </button>
              ) : (
                <div className="mt-4 w-full text-left">
                  <Alert tone="warning">This invitation was sent to {data.sentTo}, but you are signed in as {account.email}. Log out and sign in (or create an account) with that email or mobile number.</Alert>
                  <button className="btn-outline mt-3 w-full" onClick={logout}>Log out</button>
                </div>
              )}
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
