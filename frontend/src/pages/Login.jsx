import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiMail, FiLock } from 'react-icons/fi';
import Logo from '../components/ui/Logo.jsx';
import Input from '../components/ui/Input.jsx';
import Button from '../components/ui/Button.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Tela de Login. Autenticada via JWT contra POST /api/auth/login (Sprint 2).
 */
export default function Login() {
  const { showToast } = useToast();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);

    try {
      const user = await login(form.email, form.password);
      showToast(`Bem-vindo(a), ${user.name.split(' ')[0]}!`, 'success');

      const redirectTo = location.state?.from || (user.role === 'admin' ? '/admin' : '/');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const message =
        err.response?.data?.message || 'Não foi possível entrar. Verifique suas credenciais.';
      showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-soft dark:border-slate-800 dark:bg-surface-dark-elevated"
      >
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <Logo size={40} />
          <h1 className="font-display text-xl font-bold text-slate-800 dark:text-white">
            Entrar no Portal JES
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Acesse para gerenciar os Jogos Estudantis SESI.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="E-mail"
            type="email"
            name="email"
            placeholder="seuemail@sesi.org.br"
            icon={FiMail}
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />
          <Input
            label="Senha"
            type="password"
            name="password"
            placeholder="••••••••"
            icon={FiLock}
            value={form.password}
            onChange={handleChange}
            autoComplete="current-password"
            required
          />

          <Button type="submit" className="mt-2 w-full" loading={loading}>
            Entrar
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          <Link to="/" className="font-medium text-primary-500 hover:underline dark:text-primary-300">
            Voltar para a página inicial
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
