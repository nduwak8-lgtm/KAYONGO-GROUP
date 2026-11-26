import React, { useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { api } from '../../../lib/api';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import type { AdminRole, BusinessUnit, ContactMessage, JobOpportunity } from '../../../types/cms';

export const CareersAdminView: React.FC<{
  token: string;
  jobs: JobOpportunity[];
  units: BusinessUnit[];
  onRefresh: () => Promise<void>;
}> = ({ token, jobs, units, onRefresh }) => {
  const [editing, setEditing] = useState<Partial<JobOpportunity> | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<JobOpportunity | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) await api.updateJob(token, editing.id, editing);
      else await api.createJob(token, editing);
      setEditing(null);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await api.deleteJob(token, deleteTarget.id);
    setDeleteTarget(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#101F38]">
            Oportunidades Profissionais
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Publique, edite, active ou desactive vagas de emprego nas unidades da KAYONGO GROUP.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              title: { pt: '', en: '' },
              unit_id: null,
              department: { pt: '', en: '' },
              location: '',
              contract_type: { pt: 'Tempo inteiro', en: 'Full-time' },
              description: { pt: '', en: '' },
              requirements: { pt: '', en: '' },
              application_deadline: '',
              application_email: '',
              is_active: true,
            })
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#101F38] text-white cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-[#D7B56D]" aria-hidden="true" />
          <span>Publicar Vaga</span>
        </button>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="bg-white border border-slate-200 p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Título da Vaga (PT) *</label>
              <input
                type="text"
                required
                value={editing.title?.pt || ''}
                onChange={(e) =>
                  setEditing({ ...editing, title: { ...(editing.title || { pt: '', en: '' }), pt: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Job Title (EN)</label>
              <input
                type="text"
                value={editing.title?.en || ''}
                onChange={(e) =>
                  setEditing({ ...editing, title: { ...(editing.title || { pt: '', en: '' }), en: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Unidade</label>
              <select
                value={editing.unit_id || ''}
                onChange={(e) => setEditing({ ...editing, unit_id: e.target.value || null })}
                className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
              >
                <option value="">KAYONGO GROUP (Sede)</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name.pt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Local de Trabalho</label>
              <input
                type="text"
                value={editing.location || ''}
                onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Prazo de Candidatura</label>
              <input
                type="date"
                value={editing.application_deadline || ''}
                onChange={(e) => setEditing({ ...editing, application_deadline: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">E-mail de Candidatura</label>
              <input
                type="email"
                value={editing.application_email || ''}
                onChange={(e) => setEditing({ ...editing, application_email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Descrição (PT)</label>
              <textarea
                rows={3}
                value={editing.description?.pt || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    description: { ...(editing.description || { pt: '', en: '' }), pt: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Description (EN)</label>
              <textarea
                rows={3}
                value={editing.description?.en || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    description: { ...(editing.description || { pt: '', en: '' }), en: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Requisitos (PT)</label>
              <textarea
                rows={3}
                value={editing.requirements?.pt || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    requirements: { ...(editing.requirements || { pt: '', en: '' }), pt: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Requirements (EN)</label>
              <textarea
                rows={3}
                value={editing.requirements?.en || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    requirements: { ...(editing.requirements || { pt: '', en: '' }), en: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#101F38] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(editing.is_active)}
              onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
            />
            <span>Vaga Activa</span>
          </label>

          <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-xs font-medium border border-slate-300 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 text-xs font-semibold bg-[#101F38] text-white cursor-pointer"
            >
              {saving ? 'A guardar...' : 'Guardar Vaga'}
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white border border-slate-200 overflow-x-auto">
          {jobs.length === 0 ? (
            <div className="p-8 text-sm text-slate-500">Nenhuma vaga registada.</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5F6F8] border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="py-3 px-4 font-semibold">Vaga</th>
                  <th className="py-3 px-4 font-semibold">Local</th>
                  <th className="py-3 px-4 font-semibold">Prazo</th>
                  <th className="py-3 px-4 font-semibold">Estado</th>
                  <th className="py-3 px-4 font-semibold text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td className="py-3 px-4 font-semibold text-[#101F38]">{job.title.pt}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{job.location || '—'}</td>
                    <td className="py-3 px-4 text-xs font-mono tabular-nums">{job.application_deadline || '—'}</td>
                    <td className="py-3 px-4 text-xs">{job.is_active ? 'Activa' : 'Inactiva'}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => setEditing(JSON.parse(JSON.stringify(job)))}
                        className="p-1.5 text-slate-600 hover:text-[#101F38] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(job)}
                        className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar vaga"
        message={`Confirma a remoção da vaga "${deleteTarget?.title.pt}"?`}
        confirmLabel="Eliminar"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export const MessagesInboxView: React.FC<{
  token: string;
  userRole: AdminRole;
  messages: ContactMessage[];
  units: BusinessUnit[];
  onRefresh: () => Promise<void>;
}> = ({ token, userRole, messages, units, onRefresh }) => {
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);
  const unitMap = new Map(units.map((u) => [u.id, u.name.pt]));

  const updateStatus = async (id: string, status: ContactMessage['status']) => {
    await api.updateMessageStatus(token, id, status);
    await onRefresh();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await api.deleteMessage(token, deleteTarget.id);
    setDeleteTarget(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#101F38]">Mensagens Recebidas</h2>
        <p className="text-sm text-slate-600 mt-1">
          Comunicações enviadas através do formulário público de contactos.
        </p>
      </div>

      {messages.length === 0 ? (
        <div className="bg-white border border-slate-200 p-8 text-sm text-slate-500">
          Ainda não foram recebidas mensagens de contacto.
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((msg) => (
            <div key={msg.id} className="bg-white border border-slate-200 p-6 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-[#101F38]">{msg.subject}</span>
                  <span className="text-slate-400"> · </span>
                  <span className="text-xs text-slate-600">{msg.sender_name} ({msg.sender_email})</span>
                  {msg.sender_phone && (
                    <span className="text-xs text-slate-500 font-mono"> · {msg.sender_phone}</span>
                  )}
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-500">
                  {new Date(msg.created_at).toLocaleString('pt-PT')}
                </div>
              </div>

              <div className="text-xs text-slate-500">
                Destino: {(msg.target_unit_id && unitMap.get(msg.target_unit_id)) || 'KAYONGO GROUP (Geral)'} · Idioma:{' '}
                <span className="uppercase">{msg.language}</span> · Estado:{' '}
                <strong className="text-[#101F38]">
                  {msg.status === 'new' ? 'Nova' : msg.status === 'read' ? 'Lida' : 'Arquivada'}
                </strong>
              </div>

              <p className="text-sm text-[#182335] leading-relaxed whitespace-pre-line bg-[#F5F6F8] p-4 border border-slate-100">
                {msg.message}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {msg.status !== 'read' && (
                  <button
                    type="button"
                    onClick={() => updateStatus(msg.id, 'read')}
                    className="px-3 py-1.5 text-xs font-semibold border border-slate-300 hover:bg-slate-50 cursor-pointer"
                  >
                    Marcar como Lida
                  </button>
                )}
                {msg.status !== 'archived' && (
                  <button
                    type="button"
                    onClick={() => updateStatus(msg.id, 'archived')}
                    className="px-3 py-1.5 text-xs font-semibold border border-slate-300 hover:bg-slate-50 cursor-pointer"
                  >
                    Arquivar
                  </button>
                )}
                {userRole !== 'editor' && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(msg)}
                    className="px-3 py-1.5 text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-50 cursor-pointer"
                  >
                    Eliminar
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar mensagem"
        message={`Confirma a eliminação da mensagem de "${deleteTarget?.sender_email}"?`}
        confirmLabel="Eliminar"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
