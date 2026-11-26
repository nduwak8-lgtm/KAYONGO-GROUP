import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePortal } from '../../context/PortalContext';
import { api } from '../../lib/api';

export const AdminAuthGate: React.FC = () => {
  const {
    needsInitialSetup,
    bootstrapTokenRequired,
    isCheckingStatus,
    login,
    setupInitialAdmin,
  } = useAuth();
  const { data } = usePortal();

  const [mode, setMode] = useState<'login' | 'recover'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [bootstrapToken, setBootstrapToken] = useState('');

  const [recoveryCode, setRecoveryCode] = useState('');
  const [recoveryStep, setRecoveryStep] = useState<'request' | 'confirm'>('request');
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const logoUrl =
    data?.profile.logo_main_url ||
    '/assets/aistudio/Log_tipo_KAYONGO_Sem_fundo._54118e3e.png';

  const handleInitialSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (password.length < 10) {
      setErrorMessage('A palavra-passe deve ter pelo menos 10 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('As palavras-passe não coincidem.');
      return;
    }
    setSubmitting(true);
    try {
      await setupInitialAdmin({
        full_name: fullName,
        email,
        password,
        bootstrap_token: bootstrapToken || undefined,
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro na configuração inicial.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Credenciais inválidas.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setSubmitting(true);
    try {
      const res = await api.requestReset(email);
      setInfoMessage(res.message);
      setRecoveryStep('confirm');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao solicitar recuperação.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    setSubmitting(true);
    try {
      await api.confirmReset({
        email,
        recovery_code: recoveryCode,
        new_password: password,
      });
      setInfoMessage('Palavra-passe actualizada com sucesso. Pode iniciar sessão.');
      setMode('login');
      setPassword('');
      setRecoveryCode('');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Código de recuperação inválido.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101F38] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-slate-200 shadow-2xl p-8">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#be9b52]">
              KAYONGO GROUP
            </p>
            <h1 className="font-display text-xl font-bold text-[#101F38] mt-1">
              {needsInitialSetup
                ? 'Configuração Inicial do Superadministrador'
                : mode === 'recover'
                  ? 'Recuperação de Acesso'
                  : 'Painel Administrativo'}
            </h1>
          </div>
          <img
            src={logoUrl}
            alt="KAYONGO GROUP"
            className="h-11 w-auto object-contain bg-[#101F38] p-1"
          />
        </div>

        {isCheckingStatus ? (
          <div className="py-10 text-center text-sm text-slate-500">A verificar estado de autenticação...</div>
        ) : needsInitialSetup ? (
          <form onSubmit={handleInitialSetup} className="mt-6 space-y-4">
            <div className="bg-[#F5F6F8] border border-slate-200 p-3.5 text-xs text-slate-600 leading-relaxed flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#101F38] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Nenhum administrador configurado. Crie a conta inicial de{' '}
                <strong className="text-[#101F38]">Superadministrador</strong>. Este procedimento é
                bloqueado permanentemente após a criação.
              </span>
            </div>

            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                {errorMessage}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Nome completo</label>
              <input
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 focus:border-[#101F38] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">E-mail institucional</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 focus:border-[#101F38] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Palavra-passe (mín. 10 caracteres)
              </label>
              <input
                type="password"
                required
                minLength={10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 focus:border-[#101F38] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Confirmar palavra-passe
              </label>
              <input
                type="password"
                required
                minLength={10}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 focus:border-[#101F38] focus:outline-none"
              />
            </div>

            {bootstrapTokenRequired && (
              <div>
                <label className="block text-xs font-semibold text-[#101F38] mb-1">
                  Token de Inicialização (ADMIN_BOOTSTRAP_TOKEN)
                </label>
                <input
                  type="password"
                  required
                  value={bootstrapToken}
                  onChange={(e) => setBootstrapToken(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 focus:border-[#101F38] focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 text-sm font-semibold bg-[#101F38] text-white hover:bg-[#172B49] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {submitting ? 'A configurar...' : 'Criar Superadministrador'}
            </button>
          </form>
        ) : mode === 'login' ? (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            {infoMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                {infoMessage}
              </div>
            )}
            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                {errorMessage}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">E-mail</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 focus:border-[#101F38] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Palavra-passe</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 focus:border-[#101F38] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 text-sm font-semibold bg-[#101F38] text-white hover:bg-[#172B49] disabled:opacity-50 transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'A autenticar...' : 'Entrar no Painel'}</span>
            </button>

            <div className="pt-2 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setInfoMessage(null);
                  setMode('recover');
                  setRecoveryStep('request');
                }}
                className="text-[#101F38] hover:underline cursor-pointer"
              >
                Recuperar palavra-passe
              </button>
              <Link to="/pt/" className="text-slate-500 hover:text-[#101F38]">
                Voltar ao portal público
              </Link>
            </div>
          </form>
        ) : (
          <div className="mt-6 space-y-4">
            {infoMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                {infoMessage}
              </div>
            )}
            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                {errorMessage}
              </div>
            )}

            {recoveryStep === 'request' ? (
              <form onSubmit={handleRequestReset} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#101F38] mb-1">
                    E-mail da conta
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 focus:border-[#101F38] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 text-sm font-semibold bg-[#101F38] text-white hover:bg-[#172B49] cursor-pointer"
                >
                  Solicitar Código de Recuperação
                </button>
                <button
                  type="button"
                  onClick={() => setRecoveryStep('confirm')}
                  className="w-full text-xs text-[#101F38] hover:underline cursor-pointer"
                >
                  Já tenho um código de recuperação
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmReset} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#101F38] mb-1">E-mail</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 focus:border-[#101F38] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101F38] mb-1">
                    Código de Recuperação
                  </label>
                  <input
                    type="text"
                    required
                    value={recoveryCode}
                    onChange={(e) => setRecoveryCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 focus:border-[#101F38] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101F38] mb-1">
                    Nova Palavra-passe (mín. 10 caracteres)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={10}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 focus:border-[#101F38] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 text-sm font-semibold bg-[#101F38] text-white hover:bg-[#172B49] cursor-pointer"
                >
                  Redefinir Palavra-passe
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMessage(null);
              }}
              className="text-xs text-slate-500 hover:text-[#101F38] cursor-pointer"
            >
              Voltar ao login
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
