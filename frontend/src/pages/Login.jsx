import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { login, loginWithGoogle, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const signedUser = await login(email, password);
      toast.success('Signed in');
      navigate(signedUser?.role === 'admin' ? '/admin' : '/account');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 space-y-5">
        <h1 className="font-display text-2xl font-bold">Sign In</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <input type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
          <button type="submit" className="w-full rounded-lg bg-emerald-900 py-2.5 text-sm font-semibold text-white">
            Sign In with Email
          </button>
        </form>
        <button
          onClick={async () => {
            try {
              const signedUser = await loginWithGoogle();
              navigate(signedUser?.role === 'admin' ? '/admin' : '/account');
            } catch (err) {
              toast.error(err.message);
            }
          }}
          className="w-full rounded-lg border border-slate-300 py-2.5 text-sm font-semibold text-slate-800"
        >
          Continue with Google
        </button>
        <div className="flex justify-between text-xs text-slate-600">
          <button
            type="button"
            onClick={() => email ? resetPassword(email).then(() => toast.success('Password reset email sent')) : toast.error('Enter your email first')}
            className="underline"
          >
            Forgot password?
          </button>
          <Link to="/register" className="underline font-semibold text-emerald-900">Create account</Link>
        </div>
      </div>
    </main>
  );
}
