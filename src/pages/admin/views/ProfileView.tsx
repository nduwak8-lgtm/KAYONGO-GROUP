import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Plus, Save, Send, Trash2 } from 'lucide-react';
import { api } from '../../../lib/api';
import { MediaPickerModal } from '../../../components/admin/MediaPickerModal';
import type { CompanyProfileData, CompanyProfileRecord, MediaAsset, MediaCategory } from '../../../types/cms';

interface ProfileViewProps {
  token: string;
  profileRecord: CompanyProfileRecord;
  mediaAssets: MediaAsset[];
  onMediaUploaded: (asset: MediaAsset) => void;
  onSaved: () => Promise<void>;
}

function PendingTag({ value }: { value?: string }) {
  if (value && value.trim().length > 0) return null;
  return <span className="ml-2 text-[11px] font-normal text-amber-700">Pendente de preenchimento</span>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  token,
  profileRecord,
  mediaAssets,
  onMediaUploaded,
  onSaved,
}) => {
  const [form, setForm] = useState<CompanyProfileData>(
    profileRecord.draft || profileRecord.published
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pickerTarget, setPickerTarget] = useState<{
    field: 'logo_main_url' | 'logo_alt_url' | 'company_symbol_url' | 'favicon_url' | 'hero_cover_url' | 'add_photo';
    category: MediaCategory;
  } | null>(null);

  useEffect(() => {
    setForm(profileRecord.draft || profileRecord.published);
  }, [profileRecord]);

  const handleSave = async (mode: 'draft' | 'publish' | 'discard') => {
    setSaving(true);
    setFeedback(null);
    setError(null);
    try {
      await api.updateProfile(token, mode, mode === 'discard' ? undefined : form);
      await onSaved();
      setFeedback(
        mode === 'draft'
          ? 'Alterações guardadas como rascunho (ainda não publicadas no site público).'
          : mode === 'discard'
            ? 'Rascunho descartado.'
            : 'Perfil institucional publicado e sincronizado com o website público.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao guardar perfil.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#101F38]">
            PERFIL INSTITUCIONAL DA KAYONGO GROUP
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Todos os campos aceitam valores vazios até confirmação documental. Guarde como rascunho ou publique imediatamente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {profileRecord.has_unpublished_draft && (
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('discard')}
              className="px-3.5 py-2 text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Descartar Rascunho
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('draft')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold border border-[#101F38] bg-white text-[#101F38] hover:bg-slate-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Guardar Rascunho</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave('publish')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold bg-[#101F38] text-white hover:bg-[#172B49] cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-[#D7B56D]" aria-hidden="true" />
            <span>{saving ? 'A guardar...' : 'Publicar Imediatamente'}</span>
          </button>
        </div>
      </div>

      {profileRecord.has_unpublished_draft && (
        <div className="p-4 bg-amber-50 border border-amber-200 text-xs text-amber-900">
          Está a editar um <strong>rascunho não publicado</strong>. Clique em &ldquo;Publicar Imediatamente&rdquo; para actualizar o website público.
        </div>
      )}

      {feedback && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
          {feedback}
        </div>
      )}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-sm text-red-900">{error}</div>
      )}

      {/* 1. Identificação Empresarial */}
      <section className="bg-white border border-slate-200 p-6 space-y-5">
        <h3 className="font-display text-lg font-bold text-[#101F38] pb-3 border-b border-slate-200">
          1. Identificação Empresarial
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Nome Comercial
              <PendingTag value={form.trade_name} />
            </label>
            <input
              type="text"
              value={form.trade_name}
              onChange={(e) => setForm({ ...form, trade_name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Denominação Social
              <PendingTag value={form.legal_name} />
            </label>
            <input
              type="text"
              value={form.legal_name}
              onChange={(e) => setForm({ ...form, legal_name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              NIF
              <PendingTag value={form.nif} />
            </label>
            <input
              type="text"
              value={form.nif}
              onChange={(e) => setForm({ ...form, nif: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Forma Jurídica
              <PendingTag value={form.legal_form} />
            </label>
            <input
              type="text"
              value={form.legal_form}
              onChange={(e) => setForm({ ...form, legal_form: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              N.º de Registo Comercial
              <PendingTag value={form.commercial_reg_no} />
            </label>
            <input
              type="text"
              value={form.commercial_reg_no}
              onChange={(e) => setForm({ ...form, commercial_reg_no: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Data de Constituição
              <PendingTag value={form.incorporation_date} />
            </label>
            <input
              type="date"
              value={form.incorporation_date}
              onChange={(e) => setForm({ ...form, incorporation_date: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Capital Social
              <PendingTag value={form.share_capital} />
            </label>
            <input
              type="text"
              value={form.share_capital}
              onChange={(e) => setForm({ ...form, share_capital: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              País de Constituição
              <PendingTag value={form.country_of_incorporation} />
            </label>
            <input
              type="text"
              value={form.country_of_incorporation}
              onChange={(e) => setForm({ ...form, country_of_incorporation: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Objecto Social (PT)
            </label>
            <textarea
              rows={3}
              value={form.corporate_purpose.pt}
              onChange={(e) =>
                setForm({ ...form, corporate_purpose: { ...form.corporate_purpose, pt: e.target.value } })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Corporate Purpose (EN)
            </label>
            <textarea
              rows={3}
              value={form.corporate_purpose.en}
              onChange={(e) =>
                setForm({ ...form, corporate_purpose: { ...form.corporate_purpose, en: e.target.value } })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Actividade Principal (PT)
            </label>
            <input
              type="text"
              value={form.main_activity.pt}
              onChange={(e) =>
                setForm({ ...form, main_activity: { ...form.main_activity, pt: e.target.value } })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Primary Activity (EN)
            </label>
            <input
              type="text"
              value={form.main_activity.en}
              onChange={(e) =>
                setForm({ ...form, main_activity: { ...form.main_activity, en: e.target.value } })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Actividades Secundárias (PT)
            </label>
            <input
              type="text"
              value={form.secondary_activities.pt}
              onChange={(e) =>
                setForm({
                  ...form,
                  secondary_activities: { ...form.secondary_activities, pt: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Secondary Activities (EN)
            </label>
            <input
              type="text"
              value={form.secondary_activities.en}
              onChange={(e) =>
                setForm({
                  ...form,
                  secondary_activities: { ...form.secondary_activities, en: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
        </div>
      </section>

      {/* 2. Endereço e Sede */}
      <section className="bg-white border border-slate-200 p-6 space-y-5">
        <h3 className="font-display text-lg font-bold text-[#101F38] pb-3 border-b border-slate-200">
          2. Endereço e Sede
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Endereço Completo
              <PendingTag value={form.full_address} />
            </label>
            <input
              type="text"
              value={form.full_address}
              onChange={(e) => setForm({ ...form, full_address: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Rua <PendingTag value={form.street} />
            </label>
            <input
              type="text"
              value={form.street}
              onChange={(e) => setForm({ ...form, street: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Número <PendingTag value={form.street_number} />
            </label>
            <input
              type="text"
              value={form.street_number}
              onChange={(e) => setForm({ ...form, street_number: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Bairro <PendingTag value={form.neighborhood} />
            </label>
            <input
              type="text"
              value={form.neighborhood}
              onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Município <PendingTag value={form.municipality} />
            </label>
            <input
              type="text"
              value={form.municipality}
              onChange={(e) => setForm({ ...form, municipality: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Província <PendingTag value={form.province} />
            </label>
            <input
              type="text"
              value={form.province}
              onChange={(e) => setForm({ ...form, province: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              País <PendingTag value={form.country} />
            </label>
            <input
              type="text"
              value={form.country}
              onChange={(e) => setForm({ ...form, country: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Código Postal <PendingTag value={form.postal_code} />
            </label>
            <input
              type="text"
              value={form.postal_code}
              onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Latitude <PendingTag value={form.latitude} />
            </label>
            <input
              type="text"
              value={form.latitude}
              onChange={(e) => setForm({ ...form, latitude: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Longitude <PendingTag value={form.longitude} />
            </label>
            <input
              type="text"
              value={form.longitude}
              onChange={(e) => setForm({ ...form, longitude: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
            />
          </div>
          <div className="md:col-span-2 lg:col-span-4">
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              URL Incorporação de Mapa (iframe src) <PendingTag value={form.map_embed_url} />
            </label>
            <input
              type="url"
              value={form.map_embed_url}
              onChange={(e) => setForm({ ...form, map_embed_url: e.target.value })}
              placeholder="https://www.openstreetmap.org/export/embed.html?..."
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
        </div>
      </section>

      {/* 3. Contactos e Redes Sociais */}
      <section className="bg-white border border-slate-200 p-6 space-y-5">
        <h3 className="font-display text-lg font-bold text-[#101F38] pb-3 border-b border-slate-200">
          3. Contactos e Redes Sociais
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Telefone Principal <PendingTag value={form.phone_primary} />
            </label>
            <input
              type="text"
              value={form.phone_primary}
              onChange={(e) => setForm({ ...form, phone_primary: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Telefone Secundário <PendingTag value={form.phone_secondary} />
            </label>
            <input
              type="text"
              value={form.phone_secondary}
              onChange={(e) => setForm({ ...form, phone_secondary: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              WhatsApp <PendingTag value={form.whatsapp} />
            </label>
            <input
              type="text"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              E-mail Geral <PendingTag value={form.email_general} />
            </label>
            <input
              type="email"
              value={form.email_general}
              onChange={(e) => setForm({ ...form, email_general: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              E-mail Comercial <PendingTag value={form.email_commercial} />
            </label>
            <input
              type="email"
              value={form.email_commercial}
              onChange={(e) => setForm({ ...form, email_commercial: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              E-mail Institucional <PendingTag value={form.email_institutional} />
            </label>
            <input
              type="email"
              value={form.email_institutional}
              onChange={(e) => setForm({ ...form, email_institutional: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">
              Website <PendingTag value={form.website} />
            </label>
            <input
              type="url"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">LinkedIn</label>
            <input
              type="url"
              value={form.social_links.linkedin}
              onChange={(e) =>
                setForm({
                  ...form,
                  social_links: { ...form.social_links, linkedin: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">Instagram</label>
            <input
              type="url"
              value={form.social_links.instagram}
              onChange={(e) =>
                setForm({
                  ...form,
                  social_links: { ...form.social_links, instagram: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">Facebook</label>
            <input
              type="url"
              value={form.social_links.facebook}
              onChange={(e) =>
                setForm({
                  ...form,
                  social_links: { ...form.social_links, facebook: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#101F38] mb-1">YouTube</label>
            <input
              type="url"
              value={form.social_links.youtube}
              onChange={(e) =>
                setForm({
                  ...form,
                  social_links: { ...form.social_links, youtube: e.target.value },
                })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300"
            />
          </div>
        </div>
      </section>

      {/* 4. Identidade Visual */}
      <section className="bg-white border border-slate-200 p-6 space-y-5">
        <h3 className="font-display text-lg font-bold text-[#101F38] pb-3 border-b border-slate-200">
          4. Identidade Visual e Logótipos
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(
            [
              ['logo_main_url', 'Logótipo Principal', 'logos'],
              ['logo_alt_url', 'Logótipo Alternativo', 'logos'],
              ['company_symbol_url', 'Símbolo da Empresa', 'logos'],
              ['favicon_url', 'Favicon', 'logos'],
              ['hero_cover_url', 'Imagem de Capa Institucional', 'covers'],
            ] as const
          ).map(([field, label, cat]) => (
            <div key={field} className="border border-slate-200 p-4 space-y-3">
              <div className="text-xs font-semibold text-[#101F38]">{label}</div>
              <div className="h-28 bg-[#101F38] flex items-center justify-center overflow-hidden p-2">
                {form[field] ? (
                  <img
                    src={form[field]}
                    alt={label}
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-white/50">Pendente</span>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPickerTarget({ field, category: cat })}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#F5F6F8] border border-slate-300 text-[#101F38] hover:bg-slate-200 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Substituir / Carregar</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Institutional Photos */}
        <div className="pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between mb-3">
            <div className="text-xs font-semibold text-[#101F38]">Fotografias Institucionais</div>
            <button
              type="button"
              onClick={() => setPickerTarget({ field: 'add_photo', category: 'facilities' })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#101F38] text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Adicionar Fotografia</span>
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {form.institutional_photos.map((photoUrl, idx) => (
              <div key={`${photoUrl}-${idx}`} className="border border-slate-200 relative group">
                <img
                  src={photoUrl}
                  alt={`Institucional ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-28 object-cover"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      institutional_photos: form.institutional_photos.filter((_, i) => i !== idx),
                    })
                  }
                  aria-label="Remover foto"
                  className="absolute top-2 right-2 p-1.5 bg-white/90 text-red-700 hover:bg-red-700 hover:text-white cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Informações Institucionais (PT / EN) */}
      <section className="bg-white border border-slate-200 p-6 space-y-6">
        <h3 className="font-display text-lg font-bold text-[#101F38] pb-3 border-b border-slate-200">
          5. Informações Institucionais (Português &amp; Inglês)
        </h3>
        {(
          [
            ['slogan', 'Slogan Institucional', 1],
            ['hero_message', 'Mensagem Principal (Hero)', 2],
            ['group_presentation', 'Apresentação do Projecto', 6],
            ['history', 'Fundamentação e Justificação', 8],
            ['mission', 'Missão', 3],
            ['vision', 'Visão', 3],
            ['values', 'Valores', 6],
            ['strategic_objectives', 'Objectivos Estratégicos', 6],
            ['management_philosophy', 'Filosofia de Gestão', 3],
            ['corporate_responsibility', 'Responsabilidade Empresarial', 3],
            ['growth_strategy', 'Estratégia de Crescimento', 3],
          ] as const
        ).map(([key, label, rows]) => (
          <div key={key} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                {label} (PT)
              </label>
              {rows === 1 ? (
                <input
                  type="text"
                  value={form[key].pt}
                  onChange={(e) => setForm({ ...form, [key]: { ...form[key], pt: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border border-slate-300"
                />
              ) : (
                <textarea
                  rows={rows}
                  value={form[key].pt}
                  onChange={(e) => setForm({ ...form, [key]: { ...form[key], pt: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border border-slate-300"
                />
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101F38] mb-1">
                {label} (EN)
              </label>
              {rows === 1 ? (
                <input
                  type="text"
                  value={form[key].en}
                  onChange={(e) => setForm({ ...form, [key]: { ...form[key], en: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border border-slate-300"
                />
              ) : (
                <textarea
                  rows={rows}
                  value={form[key].en}
                  onChange={(e) => setForm({ ...form, [key]: { ...form[key], en: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border border-slate-300"
                />
              )}
            </div>
          </div>
        ))}
      </section>

      <MediaPickerModal
        open={Boolean(pickerTarget)}
        token={token}
        assets={mediaAssets}
        defaultCategory={pickerTarget?.category}
        onAssetUploaded={onMediaUploaded}
        onSelect={(url) => {
          if (!pickerTarget) return;
          if (pickerTarget.field === 'add_photo') {
            setForm({ ...form, institutional_photos: [...form.institutional_photos, url] });
          } else {
            setForm({ ...form, [pickerTarget.field]: url });
          }
        }}
        onClose={() => setPickerTarget(null)}
      />
    </div>
  );
};
