import React, { useState } from 'react';
import { ExternalLink, Globe, Mail, MapPin, MessageSquare, Phone } from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { UI_COPY } from '../../i18n/translations';
import { api } from '../../lib/api';
import { getWhatsAppHref } from '../../utils/routes';

export const ContactPage: React.FC = () => {
  const { data, loading, lang } = usePortal();
  const copy = UI_COPY[lang];

  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [targetUnitId, setTargetUnitId] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [websiteHp, setWebsiteHp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [lastMailtoUrl, setLastMailtoUrl] = useState<string | null>(null);

  if (loading || !data) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-16 animate-pulse space-y-6">
        <div className="h-10 w-64 bg-slate-100" />
        <div className="h-80 bg-slate-100" />
      </div>
    );
  }

  const { profile, business_units } = data;
  const brandName = profile.trade_name || 'KAYONGO GROUP';
  const mainLogo = profile.logo_main_url || '/assets/aistudio/Log_tipo_KAYONGO_Sem_fundo._54118e3e.png';

  const hasPhone = Boolean(profile.phone_primary || profile.phone_secondary || profile.whatsapp);
  const hasEmail = Boolean(
    profile.email_institutional || profile.email_general || profile.email_commercial
  );
  const primaryEmail =
    profile.email_institutional || profile.email_general || profile.email_commercial;
  const hasAddress = Boolean(
    profile.full_address ||
      profile.street ||
      profile.municipality ||
      profile.province
  );
  const socialEntries = Object.entries(profile.social_links || {}).filter(([, url]) => Boolean(url));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await api.submitContact({
        sender_name: senderName,
        sender_email: senderEmail,
        sender_phone: senderPhone,
        subject,
        message,
        target_unit_id: targetUnitId || null,
        language: lang,
        website_hp: websiteHp,
      });
      setSubmitted(true);
      setLastMailtoUrl(res.mailto_url || null);
      setSenderName('');
      setSenderEmail('');
      setSenderPhone('');
      setSubject('');
      setMessage('');
      setTargetUnitId('');

      if (res.mailto_url) {
        const link = document.createElement('a');
        link.href = res.mailto_url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Submission error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F5F6F8] min-h-[70vh]">
      <section className="bg-[#101F38] text-white py-14 sm:py-16">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              {copy.contact.title}
            </h1>
            <p className="mt-3 text-white/75 max-w-2xl leading-relaxed">{copy.contact.subtitle}</p>
          </div>
          <img
            src={mainLogo}
            alt={brandName}
            referrerPolicy="no-referrer"
            className="h-14 w-auto object-contain self-start sm:self-center"
          />
        </div>
      </section>

      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Direct Channels & Location (only shown when filled) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 p-7 space-y-5">
            <h2 className="font-display text-lg font-bold text-[#101F38]">
              {copy.contact.channelsTitle}
            </h2>

            {!hasPhone && !hasEmail && !hasAddress && socialEntries.length === 0 ? (
              <p className="text-sm text-slate-600 leading-relaxed">{copy.contact.noChannelsYet}</p>
            ) : (
              <div className="space-y-4 text-sm text-[#182335]">
                <p className="text-xs text-slate-600 leading-relaxed">
                  {copy.contact.directChannelHint}
                </p>

                <div className="space-y-2.5">
                  {profile.whatsapp && (
                    <a
                      href={getWhatsAppHref(profile.whatsapp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-between gap-3 px-4 py-3 text-sm font-semibold bg-[#101F38] text-white hover:bg-[#172B49] transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <MessageSquare className="w-4 h-4 text-[#D7B56D]" aria-hidden="true" />
                        <span>{copy.contact.directWhatsApp}</span>
                      </span>
                      <ExternalLink className="w-4 h-4 text-[#D7B56D]" aria-hidden="true" />
                    </a>
                  )}

                  {primaryEmail && (
                    <a
                      href={`mailto:${encodeURIComponent(primaryEmail)}`}
                      className="w-full inline-flex items-center justify-between gap-3 px-4 py-3 text-sm font-semibold border border-[#101F38] text-[#101F38] hover:bg-[#F5F6F8] transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Mail className="w-4 h-4 text-[#be9b52]" aria-hidden="true" />
                        <span>{copy.contact.directEmail}</span>
                      </span>
                      <ExternalLink className="w-4 h-4 text-[#be9b52]" aria-hidden="true" />
                    </a>
                  )}

                  {profile.phone_primary && (
                    <a
                      href={`tel:${profile.phone_primary.replace(/\s+/g, '')}`}
                      className="w-full inline-flex items-center justify-between gap-3 px-4 py-3 text-sm font-semibold border border-slate-300 text-[#101F38] hover:bg-[#F5F6F8] transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Phone className="w-4 h-4 text-[#be9b52]" aria-hidden="true" />
                        <span>{copy.contact.directPhone}</span>
                      </span>
                      <ExternalLink className="w-4 h-4 text-slate-500" aria-hidden="true" />
                    </a>
                  )}
                </div>

                {profile.website && (
                  <div className="flex items-start gap-3 pt-1">
                    <Globe className="w-4 h-4 text-[#be9b52] mt-0.5 shrink-0" aria-hidden="true" />
                    <a
                      href={profile.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#101F38] hover:underline break-all"
                    >
                      {profile.website}
                    </a>
                  </div>
                )}
              </div>
            )}

            {socialEntries.length > 0 && (
              <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-3 text-xs font-semibold">
                {socialEntries.map(([network, url]) => (
                  <a
                    key={network}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 border border-slate-200 text-[#101F38] hover:border-[#101F38] capitalize"
                  >
                    {network}
                  </a>
                ))}
              </div>
            )}
          </div>

          {hasAddress && (
            <div className="bg-white border border-slate-200 p-7 space-y-3">
              <h2 className="font-display text-lg font-bold text-[#101F38] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#be9b52]" aria-hidden="true" />
                <span>{copy.contact.addressTitle}</span>
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {[
                  profile.full_address ||
                    [profile.street, profile.street_number, profile.neighborhood]
                      .filter(Boolean)
                      .join(', '),
                  [profile.municipality, profile.province, profile.country]
                    .filter(Boolean)
                    .join(', '),
                ]
                  .filter(Boolean)
                  .join(' — ')}
              </p>
              {profile.map_embed_url && (
                <div className="mt-4 border border-slate-200 aspect-16/9 overflow-hidden">
                  <iframe
                    src={profile.map_embed_url}
                    title={brandName}
                    className="w-full h-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7">
          <div className="bg-white border border-slate-200 p-8">
            <h2 className="font-display text-xl font-bold text-[#101F38] mb-6">
              {copy.contact.formTitle}
            </h2>

            {submitted && (
              <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 space-y-3">
                <p>{copy.contact.success}</p>
                {lastMailtoUrl && (
                  <a
                    href={lastMailtoUrl}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#101F38] text-white hover:bg-[#172B49] transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#D7B56D]" aria-hidden="true" />
                    <span>{copy.contact.openEmailCta}</span>
                  </a>
                )}
              </div>
            )}

            {errorMsg && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 text-sm text-red-900">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Honeypot anti-bot field */}
              <div className="hidden" aria-hidden="true">
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={websiteHp}
                  onChange={(e) => setWebsiteHp(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-[#101F38] mb-1.5">
                    {copy.contact.nameLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 focus:border-[#101F38] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101F38] mb-1.5">
                    {copy.contact.emailLabel} *
                  </label>
                  <input
                    type="email"
                    required
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 focus:border-[#101F38] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-[#101F38] mb-1.5">
                    {copy.contact.phoneLabel}
                  </label>
                  <input
                    type="text"
                    value={senderPhone}
                    onChange={(e) => setSenderPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 focus:border-[#101F38] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#101F38] mb-1.5">
                    {copy.contact.unitLabel}
                  </label>
                  <select
                    value={targetUnitId}
                    onChange={(e) => setTargetUnitId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 bg-white focus:border-[#101F38] focus:outline-none"
                  >
                    <option value="">{copy.contact.generalGroup}</option>
                    {business_units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name[lang] || u.name.pt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101F38] mb-1.5">
                  {copy.contact.subjectLabel}
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 focus:border-[#101F38] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#101F38] mb-1.5">
                  {copy.contact.messageLabel} *
                </label>
                <textarea
                  required
                  minLength={5}
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 focus:border-[#101F38] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 text-sm font-semibold bg-[#101F38] text-white hover:bg-[#172B49] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {submitting ? copy.contact.sending : copy.contact.submit}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
};
