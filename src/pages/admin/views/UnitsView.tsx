import React, { useState } from 'react';
import { Edit3, Eye, EyeOff, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { api } from '../../../lib/api';
import { STATUS_LABELS } from '../../../i18n/translations';
import { MediaPickerModal } from '../../../components/admin/MediaPickerModal';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import type { AdminRole, BusinessUnit, MediaAsset, OperationalStatus } from '../../../types/cms';

interface UnitsViewProps {
  token: string;
  userRole: AdminRole;
  units: BusinessUnit[];
  mediaAssets: MediaAsset[];
  onMediaUploaded: (asset: MediaAsset) => void;
  onRefresh: () => Promise<void>;
}

const EMPTY_UNIT: Partial<BusinessUnit> = {
  slug: '',
  name: { pt: '', en: '' },
  sector: { pt: '', en: '' },
  short_presentation: { pt: '', en: '' },
  description: { pt: '', en: '' },
  services_list: { pt: [], en: [] },
  objectives: { pt: '', en: '' },
  logo_url: '',
  cover_image_url: '',
  gallery: [],
  contact_email: '',
  contact_phone: '',
  operational_status: 'planned',
  is_visible: true,
  display_order: 1,
  supported_languages: ['pt', 'en'],
};

export const UnitsView: React.FC<UnitsViewProps> = ({
  token,
  userRole,
  units,
  mediaAssets,
  onMediaUploaded,
  onRefresh,
}) => {
  const [editing, setEditing] = useState<Partial<BusinessUnit> | null>(null);
  const [servicesPtText, setServicesPtText] = useState('');
  const [servicesEnText, setServicesEnText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BusinessUnit | null>(null);
  const [pickerField, setPickerField] = useState<'logo_url' | 'cover_image_url' | 'gallery' | null>(null);

  const openEditor = (unit?: BusinessUnit) => {
    const target = unit ? JSON.parse(JSON.stringify(unit)) : { ...EMPTY_UNIT, display_order: units.length + 1 };
    setEditing(target);
    setServicesPtText((target.services_list?.pt || []).join('\n'));
    setServicesEnText((target.services_list?.en || []).join('\n'));
    setError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const payload: Partial<BusinessUnit> = {
        ...editing,
        services_list: {
          pt: servicesPtText.split('\n').map((s) => s.trim()).filter(Boolean),
          en: servicesEnText.split('\n').map((s) => s.trim()).filter(Boolean),
        },
      };
      if (editing.id) {
        await api.updateUnit(token, editing.id, payload);
      } else {
        await api.createUnit(token, payload);
      }
      setEditing(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao guardar unidade.');
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = async (unit: BusinessUnit) => {
    await api.updateUnit(token, unit.id, { ...unit, is_visible: !unit.is_visible });
    await onRefresh();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await api.deleteUnit(token, deleteTarget.id);
    setDeleteTarget(null);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#101F38]">
            Unidades Empresariais
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Adicione, edite, oculte, reactive ou ajuste o estado operacional real de cada empresa do grupo.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openEditor()}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#101F38] text-white hover:bg-[#172B49] cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-[#D7B56D]" aria-hidden="true" />
          <span>Nova Unidade Empresarial</span>
        </button>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="bg-white border border-slate-200 p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h3 className="font-display text-lg font-bold text-[#101F38]">
              {editing.id ? 'Editar Unidade Empresarial' : 'Criar Unidade Empresarial'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-slate-500 hover:text-[#101F38] cursor-pointer"
            >
              Cancelar
            </button>
          </div>

          {error && <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Nome (PT) *</label>
              <input
                type="text"
                required
                value={editing.name?.pt || ''}
                onChange={(e) =>
                  setEditing({ ...editing, name: { ...(editing.name || { pt: '', en: '' }), pt: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Name (EN) *</label>
              <input
                type="text"
                required
                value={editing.name?.en || ''}
                onChange={(e) =>
                  setEditing({ ...editing, name: { ...(editing.name || { pt: '', en: '' }), en: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Slug URL</label>
              <input
                type="text"
                value={editing.slug || ''}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                placeholder="kayongo-logistica"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Sector (PT)</label>
              <input
                type="text"
                value={editing.sector?.pt || ''}
                onChange={(e) =>
                  setEditing({ ...editing, sector: { ...(editing.sector || { pt: '', en: '' }), pt: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Sector (EN)</label>
              <input
                type="text"
                value={editing.sector?.en || ''}
                onChange={(e) =>
                  setEditing({ ...editing, sector: { ...(editing.sector || { pt: '', en: '' }), en: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Estado Operacional
              </label>
              <select
                value={editing.operational_status || 'planned'}
                onChange={(e) =>
                  setEditing({ ...editing, operational_status: e.target.value as OperationalStatus })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 bg-white"
              >
                <option value="planned">Planeada</option>
                <option value="in_development">Em desenvolvimento</option>
                <option value="operational_prep">Em preparação operacional</option>
                <option value="operational">Em funcionamento</option>
                <option value="suspended">Temporariamente suspensa</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Ordem</label>
              <input
                type="number"
                value={editing.display_order || 1}
                onChange={(e) => setEditing({ ...editing, display_order: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Apresentação Curta (PT)</label>
              <textarea
                rows={2}
                value={editing.short_presentation?.pt || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    short_presentation: { ...(editing.short_presentation || { pt: '', en: '' }), pt: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Short Presentation (EN)</label>
              <textarea
                rows={2}
                value={editing.short_presentation?.en || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    short_presentation: { ...(editing.short_presentation || { pt: '', en: '' }), en: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Descrição Completa (PT)</label>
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
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Full Description (EN)</label>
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
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Lista de Serviços PT (um por linha)
              </label>
              <textarea
                rows={4}
                value={servicesPtText}
                onChange={(e) => setServicesPtText(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                Services List EN (one per line)
              </label>
              <textarea
                rows={4}
                value={servicesEnText}
                onChange={(e) => setServicesEnText(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Objectivos (PT)</label>
              <textarea
                rows={2}
                value={editing.objectives?.pt || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    objectives: { ...(editing.objectives || { pt: '', en: '' }), pt: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Objectives (EN)</label>
              <textarea
                rows={2}
                value={editing.objectives?.en || ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    objectives: { ...(editing.objectives || { pt: '', en: '' }), en: e.target.value },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">E-mail específico</label>
              <input
                type="email"
                value={editing.contact_email || ''}
                onChange={(e) => setEditing({ ...editing, contact_email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">Telefone específico</label>
              <input
                type="text"
                value={editing.contact_phone || ''}
                onChange={(e) => setEditing({ ...editing, contact_phone: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
              />
            </div>
          </div>

          {/* Media selectors */}
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPickerField('logo_url')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 bg-[#F5F6F8] cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{editing.logo_url ? 'Substituir Logótipo' : 'Definir Logótipo'}</span>
            </button>
            <button
              type="button"
              onClick={() => setPickerField('cover_image_url')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 bg-[#F5F6F8] cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{editing.cover_image_url ? 'Substituir Capa' : 'Definir Imagem de Capa'}</span>
            </button>
            <button
              type="button"
              onClick={() => setPickerField('gallery')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 bg-[#F5F6F8] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Adicionar à Galeria ({editing.gallery?.length || 0})</span>
            </button>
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
              {saving ? 'A guardar...' : 'Guardar Unidade'}
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F5F6F8] border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Ordem</th>
                <th className="py-3 px-4 font-semibold">Unidade</th>
                <th className="py-3 px-4 font-semibold">Sector</th>
                <th className="py-3 px-4 font-semibold">Estado Operacional</th>
                <th className="py-3 px-4 font-semibold">Visibilidade</th>
                <th className="py-3 px-4 font-semibold text-right">Acções</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {units.map((unit) => (
                <tr key={unit.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono tabular-nums text-xs">{unit.display_order}</td>
                  <td className="py-3 px-4 font-semibold text-[#101F38]">{unit.name.pt}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{unit.sector.pt}</td>
                  <td className="py-3 px-4 text-xs font-medium text-[#101F38]">
                    {STATUS_LABELS[unit.operational_status].pt}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    {unit.is_visible ? 'Pública' : 'Oculta'}
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleVisibility(unit)}
                      title={unit.is_visible ? 'Ocultar' : 'Reactivar'}
                      className="p-1.5 text-slate-600 hover:text-[#101F38] cursor-pointer"
                    >
                      {unit.is_visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditor(unit)}
                      title="Editar"
                      className="p-1.5 text-slate-600 hover:text-[#101F38] cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    {userRole !== 'editor' && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(unit)}
                        title="Eliminar"
                        className="p-1.5 text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <MediaPickerModal
        open={Boolean(pickerField)}
        token={token}
        assets={mediaAssets}
        defaultCategory="covers"
        onAssetUploaded={onMediaUploaded}
        onSelect={(url) => {
          if (!editing || !pickerField) return;
          if (pickerField === 'gallery') {
            setEditing({ ...editing, gallery: [...(editing.gallery || []), url] });
          } else {
            setEditing({ ...editing, [pickerField]: url });
          }
        }}
        onClose={() => setPickerField(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remover unidade empresarial"
        message={`Tem a certeza de que deseja eliminar "${deleteTarget?.name.pt}"? Esta acção pode ser revertida apenas através do histórico se necessário.`}
        confirmLabel="Eliminar"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
