import React, { useState } from 'react';
import { Download, Key, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { api } from '../../../lib/api';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import type {
  AdminRole,
  AdminUserPublic,
  AuditLogEntry,
  SiteSettings,
} from '../../../types/cms';

export const UsersManagementView: React.FC<{
  token: string;
  currentUserId: string;
  currentUserRole: AdminRole;
  users: AdminUserPublic[];
  onRefresh: () => Promise<void>;
}> = ({ token, currentUserId, currentUserRole, users, onRefresh }) => {
  const [creating, setCreating] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AdminRole>('editor');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [recoveryOutput, setRecoveryOutput] = useState<{ email: string; code: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUserPublic | null>(null);

  if (currentUserRole === 'editor') {
    return (
      <div className="bg-white border border-slate-200 p-8 text-sm text-slate-600">
        Editores de conteúdo não têm permissão para gerir utilizadores ou credenciais.
      </div>
    );
  }

  const isSuperAdmin = currentUserRole === 'super_admin';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.createUser(token, { full_name: fullName, email, role, password });
      setCreating(false);
      setFullName('');
      setEmail('');
      setPassword('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar utilizador.');
    }
  };

  const handleRoleChange = async (userId: string, nextRole: AdminRole) => {
    setError(null);
    try {
      await api.updateUser(token, userId, { role: nextRole });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao actualizar permissão.');
    }
  };

  const handleToggleActive = async (user: AdminUserPublic) => {
    setError(null);
    try {
      await api.updateUser(token, user.id, { is_active: !user.is_active });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao alterar estado.');
    }
  };

  const handleIssueRecovery = async (user: AdminUserPublic) => {
    setError(null);
    try {
      const res = await api.issueUserRecovery(token, user.id);
      setRecoveryOutput({ email: user.email, code: res.code });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar código de recuperação.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setError(null);
    try {
      await api.deleteUser(token, deleteTarget.id);
      setDeleteTarget(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover utilizador.');
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#101F38]">
            Utilizadores e Permissões
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Controlo de acessos por perfil: Superadministrador, Administrador e Editor de Conteúdo.
          </p>
        </div>
        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#101F38] text-white cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 text-[#D7B56D]" aria-hidden="true" />
            <span>Adicionar Utilizador</span>
          </button>
        )}
      </div>

      {error && <div className="p-4 bg-red-50 border border-red-200 text-xs text-red-900">{error}</div>}

      {recoveryOutput && (
        <div className="p-4 bg-[#F5F6F8] border border-[#D7B56D] text-xs space-y-1">
          <div className="font-semibold text-[#101F38]">
            Código temporário de recuperação emitido para {recoveryOutput.email} (válido por 30 minutos):
          </div>
          <div className="font-mono text-base font-bold text-[#101F38]">{recoveryOutput.code}</div>
        </div>
      )}

      {creating && isSuperAdmin && (
        <form onSubmit={handleCreate} className="bg-white border border-slate-200 p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Nome Completo *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">E-mail *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Nível de Acesso</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as AdminRole)}
                className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
              >
                <option value="editor">Editor de conteúdo</option>
                <option value="admin">Administrador</option>
                <option value="super_admin">Superadministrador</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Palavra-passe Inicial (mín. 10 caracteres) *
              </label>
              <input
                type="password"
                required
                minLength={10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="px-4 py-2 text-xs font-medium border border-slate-300 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold bg-[#101F38] text-white cursor-pointer"
            >
              Criar Utilizador
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F5F6F8] border-b border-slate-200 text-xs text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold">Nome</th>
              <th className="py-3 px-4 font-semibold">E-mail</th>
              <th className="py-3 px-4 font-semibold">Perfil</th>
              <th className="py-3 px-4 font-semibold">Estado</th>
              <th className="py-3 px-4 font-semibold text-right">Acções</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 px-4 font-semibold text-[#101F38]">{u.full_name}</td>
                <td className="py-3 px-4 text-xs text-slate-600">{u.email}</td>
                <td className="py-3 px-4 text-xs">
                  {isSuperAdmin && u.id !== currentUserId ? (
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value as AdminRole)}
                      className="px-2 py-1 text-xs border border-slate-300 bg-white"
                    >
                      <option value="super_admin">Superadministrador</option>
                      <option value="admin">Administrador</option>
                      <option value="editor">Editor de conteúdo</option>
                    </select>
                  ) : (
                    <span>
                      {u.role === 'super_admin'
                        ? 'Superadministrador'
                        : u.role === 'admin'
                          ? 'Administrador'
                          : 'Editor de conteúdo'}
                    </span>
                  )}
                </td>
                <td className="py-3 px-4 text-xs">{u.is_active ? 'Activo' : 'Suspenso'}</td>
                <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                  {isSuperAdmin && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleIssueRecovery(u)}
                        title="Emitir código de recuperação"
                        className="p-1.5 text-slate-600 hover:text-[#101F38] cursor-pointer"
                      >
                        <Key className="w-4 h-4" />
                      </button>
                      {u.id !== currentUserId && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            className="px-2 py-1 text-xs border border-slate-300 cursor-pointer"
                          >
                            {u.is_active ? 'Suspender' : 'Activar'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remover utilizador"
        message={`Confirma a remoção definitiva do utilizador "${deleteTarget?.email}"?`}
        confirmLabel="Remover"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export const AuditLogsView: React.FC<{
  token: string;
  currentUserRole: AdminRole;
  logs: AuditLogEntry[];
  onRefresh: () => Promise<void>;
}> = ({ token, currentUserRole, logs, onRefresh }) => {
  const [restoreTarget, setRestoreTarget] = useState<AuditLogEntry | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const confirmRestore = async () => {
    if (!restoreTarget) return;
    await api.restoreAuditSnapshot(token, restoreTarget.id);
    setRestoreTarget(null);
    setFeedback('Versão anterior restaurada com sucesso.');
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#101F38]">
          Histórico de Alterações
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Registo auditável de acções administrativas, publicações e restauro de versões anteriores.
        </p>
      </div>

      {feedback && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {feedback}
        </div>
      )}

      <div className="bg-white border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F5F6F8] border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold">Data e Hora</th>
              <th className="py-3 px-4 font-semibold">Utilizador</th>
              <th className="py-3 px-4 font-semibold">Entidade</th>
              <th className="py-3 px-4 font-semibold">Acção</th>
              <th className="py-3 px-4 font-semibold">Descrição</th>
              <th className="py-3 px-4 font-semibold text-right">Recuperação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="py-3 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                  {new Date(log.created_at).toLocaleString('pt-PT')}
                </td>
                <td className="py-3 px-4 text-[#101F38]">{log.user_email}</td>
                <td className="py-3 px-4 font-mono text-slate-600">{log.entity_type}</td>
                <td className="py-3 px-4 uppercase font-mono">{log.action}</td>
                <td className="py-3 px-4 text-[#182335]">{log.summary}</td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  {log.previous_snapshot && currentUserRole !== 'editor' ? (
                    <button
                      type="button"
                      onClick={() => setRestoreTarget(log)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold border border-slate-300 hover:bg-slate-50 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Restaurar</span>
                    </button>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(restoreTarget)}
        title="Restaurar versão anterior"
        message={`Pretende restaurar "${restoreTarget?.entity_type}" para o estado anterior ao registo "${restoreTarget?.summary}"?`}
        confirmLabel="Restaurar"
        destructive={false}
        onConfirm={confirmRestore}
        onCancel={() => setRestoreTarget(null)}
      />
    </div>
  );
};

export const SiteSettingsView: React.FC<{
  token: string;
  currentUserRole: AdminRole;
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
}> = ({ token, currentUserRole, settings, onRefresh }) => {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  if (currentUserRole === 'editor') {
    return (
      <div className="bg-white border border-slate-200 p-8 text-sm text-slate-600">
        Apenas Administradores e Superadministradores podem alterar configurações globais de SEO e sistema.
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      await api.updateSettings(token, form);
      await onRefresh();
      setSavedMsg('Configurações guardadas com sucesso.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#101F38]">
            Configurações de SEO e Cópias de Segurança
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Metadados globais para motores de pesquisa, Search Console, Analytics e exportação de dados.
          </p>
        </div>
        <button
          type="button"
          onClick={() => api.downloadExport(token)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border border-[#101F38] bg-white text-[#101F38] hover:bg-slate-50 cursor-pointer shrink-0"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Exportar Backup JSON</span>
        </button>
      </div>

      {savedMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="bg-white border border-slate-200 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">Idioma Predefinido</label>
            <select
              value={form.default_language}
              onChange={(e) => setForm({ ...form, default_language: e.target.value as 'pt' | 'en' })}
              className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
            >
              <option value="pt">Português (PT)</option>
              <option value="en">Inglês (EN)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Google Analytics ID (opcional)
            </label>
            <input
              type="text"
              value={form.google_analytics_id}
              onChange={(e) => setForm({ ...form, google_analytics_id: e.target.value })}
              placeholder="G-XXXXXXXXXX"
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Descrição SEO Predefinida (PT)
            </label>
            <textarea
              rows={2}
              value={form.seo_default_description.pt}
              onChange={(e) =>
                setForm({
                  ...form,
                  seo_default_description: { ...form.seo_default_description, pt: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Default SEO Description (EN)
            </label>
            <textarea
              rows={2}
              value={form.seo_default_description.en}
              onChange={(e) =>
                setForm({
                  ...form,
                  seo_default_description: { ...form.seo_default_description, en: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Google Search Console Verification Token (opcional)
            </label>
            <input
              type="text"
              value={form.google_search_console_meta}
              onChange={(e) => setForm({ ...form, google_search_console_meta: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 text-xs font-semibold bg-[#101F38] text-white hover:bg-[#172B49] cursor-pointer"
        >
          {saving ? 'A guardar...' : 'Guardar Configurações'}
        </button>
      </form>
    </div>
  );
};
