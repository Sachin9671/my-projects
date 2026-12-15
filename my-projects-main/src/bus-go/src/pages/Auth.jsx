import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiMail, FiLock, FiUser, FiPhone, FiMapPin, FiKey } from 'react-icons/fi';
import { FaBus } from 'react-icons/fa';
import { useApp } from '../context/AppContext';
import { useForm } from '../hooks';
import { validateEmail, validatePassword } from '../utils';

function validateLogin(values) {
  const errors = {};
  if (!validateEmail(values.email)) errors.email = 'Please enter a valid email address.';
  if (!validatePassword(values.password)) errors.password = 'Password must be at least 6 characters.';
  return errors;
}

function validateRegister(values) {
  const errors = {};
  if (!values.name || values.name.trim().length < 2) errors.name = 'Full name is required.';
  if (!validateEmail(values.email)) errors.email = 'Please enter a valid email address.';
  if (!validatePassword(values.password)) errors.password = 'Password must be at least 6 characters.';
  return errors;
}

export default function Auth({ initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode);
  const { login, register, currentUser, toast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/dashboard';

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (currentUser) {
      navigate(currentUser.role === 'admin' && redirectTo === '/dashboard' ? '/admin' : redirectTo, {
        replace: true,
      });
    }
  }, [currentUser, navigate, redirectTo]);

  const loginForm = useForm({ email: '', password: '' }, validateLogin);
  const registerForm = useForm(
    { name: '', email: '', password: '', phone: '', city: 'Delhi' },
    validateRegister
  );

  const onLoginSubmit = loginForm.handleSubmit((vals) => {
    const res = login(vals.email, vals.password);
    if (!res.success) {
      toast.error(res.message);
      loginForm.setErrors({ password: res.message });
    } else {
      toast.success(res.message);
      navigate(res.user.role === 'admin' && redirectTo === '/dashboard' ? '/admin' : redirectTo, {
        replace: true,
      });
    }
  });

  const onRegisterSubmit = registerForm.handleSubmit((vals) => {
    const res = register(vals);
    if (!res.success) {
      toast.error(res.message);
      registerForm.setErrors({ email: res.message });
    } else {
      toast.success(res.message);
      navigate(redirectTo, { replace: true });
    }
  });

  const handleQuickDemo = (email, password) => {
    setMode('login');
    const res = login(email, password);
    if (res.success) {
      toast.success(res.message);
      navigate(res.user.role === 'admin' && redirectTo === '/dashboard' ? '/admin' : redirectTo, {
        replace: true,
      });
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-5xl items-center justify-center px-4 py-12 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid w-full overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-soft md:grid-cols-12"
      >
        {/* Left Brand Panel */}
        <div className="bg-gradient-to-br from-rose-600 via-rose-700 to-slate-900 p-8 text-white md:col-span-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
              <FaBus className="h-6 w-6" />
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight">Welcome to BusGo</h1>
            <p className="text-sm leading-relaxed text-rose-100">
              Sign in to manage bookings, view digital QR E-Tickets, apply member promo codes, and rebook past journeys in seconds.
            </p>
          </div>

          <div className="mt-8 space-y-3 rounded-2xl bg-black/25 p-4 backdrop-blur-sm">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-200">
              <FiKey /> Quick Demo Access
            </p>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 rounded-xl bg-white/10 px-3 py-2">
                <div>
                  <p className="font-bold">Demo User</p>
                  <p className="text-rose-100/80">demo@busgo.com / demo123</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('demo@busgo.com', 'demo123')}
                  className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-50"
                >
                  Use Demo
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-white/10 px-3 py-2">
                <div>
                  <p className="font-bold">Admin Account</p>
                  <p className="text-rose-100/80">admin@busgo.com / admin123</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickDemo('admin@busgo.com', 'admin123')}
                  className="rounded-lg bg-amber-300 px-2.5 py-1 text-[11px] font-bold text-slate-900 hover:bg-amber-200"
                >
                  Use Admin
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 md:col-span-7">
          {/* Tabs */}
          <div className="mb-6 grid grid-cols-2 rounded-2xl bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`rounded-xl py-2.5 text-sm font-bold transition-all ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`rounded-xl py-2.5 text-sm font-bold transition-all ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Create Account
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={onLoginSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Email Address</label>
                <div className="relative">
                  <FiMail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    name="email"
                    type="email"
                    value={loginForm.values.email}
                    onChange={loginForm.handleChange}
                    placeholder="demo@busgo.com"
                    className="input-field pl-10"
                  />
                </div>
                {loginForm.errors.email && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{loginForm.errors.email}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Password</label>
                <div className="relative">
                  <FiLock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    name="password"
                    type="password"
                    value={loginForm.values.password}
                    onChange={loginForm.handleChange}
                    placeholder="••••••"
                    className="input-field pl-10"
                  />
                </div>
                {loginForm.errors.password && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{loginForm.errors.password}</p>
                )}
              </div>

              <button type="submit" className="btn-primary w-full py-3 mt-2">
                Sign In to BusGo
              </button>
            </form>
          ) : (
            <form onSubmit={onRegisterSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Full Name</label>
                <div className="relative">
                  <FiUser className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    name="name"
                    type="text"
                    value={registerForm.values.name}
                    onChange={registerForm.handleChange}
                    placeholder="Your Full Name"
                    className="input-field pl-10"
                  />
                </div>
                {registerForm.errors.name && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{registerForm.errors.name}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Email Address</label>
                <div className="relative">
                  <FiMail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    name="email"
                    type="email"
                    value={registerForm.values.email}
                    onChange={registerForm.handleChange}
                    placeholder="you@example.com"
                    className="input-field pl-10"
                  />
                </div>
                {registerForm.errors.email && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{registerForm.errors.email}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Phone</label>
                  <div className="relative">
                    <FiPhone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      name="phone"
                      type="tel"
                      value={registerForm.values.phone}
                      onChange={registerForm.handleChange}
                      placeholder="9876543210"
                      className="input-field pl-10"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">City</label>
                  <div className="relative">
                    <FiMapPin className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      name="city"
                      type="text"
                      value={registerForm.values.city}
                      onChange={registerForm.handleChange}
                      placeholder="Delhi"
                      className="input-field pl-10"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">
                  Password (min 6 characters)
                </label>
                <div className="relative">
                  <FiLock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    name="password"
                    type="password"
                    value={registerForm.values.password}
                    onChange={registerForm.handleChange}
                    placeholder="Minimum 6 characters"
                    className="input-field pl-10"
                  />
                </div>
                {registerForm.errors.password && (
                  <p className="mt-1 text-xs font-medium text-rose-600">{registerForm.errors.password}</p>
                )}
              </div>

              <button type="submit" className="btn-primary w-full py-3 mt-2">
                Create Free Account
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
