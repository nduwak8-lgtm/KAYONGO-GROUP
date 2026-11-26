import React, { useState } from 'react';
import { Edit3, Eye, EyeOff, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { api } from '../../../lib/api';
import { MediaPickerModal } from '../../../components/admin/MediaPickerModal';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import type { BusinessUnit, MediaAsset, ServiceItem } from '../../../types/cms';

interface ServicesViewProps {
  token: string;
  services: ServiceItem[];
  units: BusinessUnit[];
  mediaAssets: MediaAsset[];
  onMediaUploaded: (asset: MediaAsset) => void;
  onRefresh: () => Promise<void>;
}

const EMPTY_SERVICE: Partial<ServiceItem> = {
  unit_id: null,
  category: { pt: '', en: '' },
  title: { pt: '', en: '' },
  description: { pt: '', en: '' },
  image_url: '',
  optional_price: '',
  contact_info: '',
  availability_status: 'upcoming',
  is_visible: true,
  display_order: 1,
};

export const ServicesView: React.FC<ServicesViewProps> = ({
  token,
  services,
  units,
  mediaAssets,
  onMediaUploaded,
  onRefresh,
}) => {
  const [editing, setEditing] = useState<Partial<ServiceItem> | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ServiceItem | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const unitMap = new Map(units.map((u) => [u.id, u.name.pt]));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        await api.updateService(token, editing.id, editing);
      } else {
        await api.createService(token, editing);
      }
      setEditing(null);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = async (srv: ServiceItem) => {
    await api.updateService(token, srv.id, { ...srv, is_visible: !srv.is_visible });
    await onRefresh();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await api.deleteService(token, deleteTarget.id);
    setDeleteTarget(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#101F38]">Gestão de Serviços</h2>
          <p className="text-sm text-slate-600 mt-1">
            Crie, associe às unidades empresariais, defina disponibilidade e controle a visibilidade pública.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ ...EMPTY_SERVICE, display_order: services.length + 1 })}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#101F38] text-white hover:bg-[#172B49] cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-[#D7B56D]" aria-hidden="true" />
          <span>Novo Serviço</span>
        </button>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="bg-white border border-slate-200 p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h3 className="font-display text-lg font-bold text-[#101F38]">
              {editing.id ? 'Editar Serviço' : 'Novo Serviço'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-slate-500 hover:text-[#101F38] cursor-pointer"
            >
              Cancelar
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Título (PT) *</label>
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
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Title (EN) *</label>
              <input
                type="text"
                required
                value={editing.title?.en || ''}
                onChange={(e) =>
                  setEditing({ ...editing, title: { ...(editing.title || { pt: '', en: '' }), en: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Categoria (PT)</label>
              <input
                type="text"
                value={editing.category?.pt || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    category: { ...(editing.category || { pt: '', en: '' }), pt: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Category (EN)</label>
              <input
                type="text"
                value={editing.category?.en || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    category: { ...(editing.category || { pt: '', en: '' }), en: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Unidade Empresarial Associada
              </label>
              <select
                value={editing.unit_id || ''}
                onChange={(e) => setEditing({ ...editing, unit_id: e.target.value || null })}
                className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
              >
                <option value="">KAYONGO GROUP (Geral)</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name.pt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Disponibilidade</label>
              <select
                value={editing.availability_status || 'upcoming'}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    availability_status: e.target.value as ServiceItem['availability_status'],
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
              >
                <option value="available">Disponível</option>
                <option value="upcoming">Em preparação</option>
                <option value="unavailable">Temporariamente indisponível</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Preço Opcional</label>
              <input
                type="text"
                value={editing.optional_price || ''}
                onChange={(e) => setEditing({ ...editing, optional_price: e.target.value })}
                placeholder="Ex: Sob consulta"
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Descrição (PT)</label>
              <textarea
                rows={4}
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
                rows={4}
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
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 bg-[#F5F6F8] cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{editing.image_url ? 'Substituir Imagem' : 'Seleccionar Imagem'}</span>
            </button>
            {editing.image_url && (
              <span className="text-xs font-mono text-slate-500 truncate max-w-xs">{editing.image_url}</span>
            )}
          </div>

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
              className="px-6 py-2 text-xs font-semibold bg-[#101F38] text-white hover:bg-[#172B49] cursor-pointer"
            >
              {saving ? 'A guardar...' : 'Guardar Serviço'}
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F6F8] border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Serviço</th>
                <th className="py-3 px-4 font-semibold">Categoria</th>
                <th className="py-3 px-4 font-semibold">Unidade</th>
                <th className="py-3 px-4 font-semibold">Disponibilidade</th>
                <th className="py-3 px-4 font-semibold text-right">Acções</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {services.map((srv) => (
                <tr key={srv.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-semibold text-[#101F38]">{srv.title.pt}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{srv.category.pt}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    {(srv.unit_id && unitMap.get(srv.unit_id)) || 'KAYONGO GROUP'}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    {srv.availability_status === 'available'
                      ? 'Disponível'
                      : srv.availability_status === 'upcoming'
                        ? 'Em preparação'
                        : 'Indisponível'}
                    {!srv.is_visible ? ' · Oculto' : ''}
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleVisibility(srv)}
                      className="p-1.5 text-slate-600 hover:text-[#101F38] cursor-pointer"
                      title={srv.is_visible ? 'Ocultar' : 'Mostrar'}
                    >
                      {srv.is_visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(JSON.parse(JSON.stringify(srv)))}
                      className="p-1.5 text-slate-600 hover:text-[#101F38] cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(srv)}
                      className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <MediaPickerModal
        open={pickerOpen}
        token={token}
        assets={mediaAssets}
        defaultCategory="services"
        onAssetUploaded={onMediaUploaded}
        onSelect={(url) => {
          if (editing) setEditing({ ...editing, image_url: url });
        }}
        onClose={() => setPickerOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Eliminar serviço"
        message={`Confirma a remoção definitiva do serviço "${deleteTarget?.title.pt}"?`}
        confirmLabel="Eliminar"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
