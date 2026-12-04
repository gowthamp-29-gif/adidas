import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as any)?.from || '/account';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({ name, email, phone, password });
      navigate(from, { replace: true });
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not create account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white text-black pt-28 pb-24 min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md border border-black p-8 sm:p-10 space-y-6">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#808080]">Join STRIDE Atelier</p>
          <h1 className="font-display text-4xl font-bold uppercase tracking-tight mt-1">
            Create Account
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Mercer"
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] focus:border-black outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] focus:border-black outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1.5">
              Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 0192"
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] focus:border-black outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.12em] mb-1.5">
              Password (min 6 characters)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] focus:border-black outline-none"
            />
          </div>

          {error && <p className="text-xs font-medium text-black border border-black p-2.5 bg-[#F2F2F2]">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-black text-white text-xs font-semibold tracking-[0.18em] uppercase hover:bg-[#222222] disabled:bg-[#808080] cursor-pointer"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#E5E5E5] flex items-center justify-between text-xs">
          <span className="text-[#808080]">Already registered?</span>
          <Link to="/login" state={{ from }} className="font-semibold uppercase tracking-[0.12em] underline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
