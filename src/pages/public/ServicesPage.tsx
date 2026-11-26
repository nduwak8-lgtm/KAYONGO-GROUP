import React, { useMemo, useState } from 'react';
import { usePortal } from '../../context/PortalContext';
import { UI_COPY } from '../../i18n/translations';
import { BrandImage } from '../../components/common/BrandImage';

export const ServicesPage: React.FC = () => {
  const { data, loading, lang } = usePortal();
  const copy = UI_COPY[lang];
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories = useMemo(() => {
    if (!data) return [];
    const set = new Set<string>();
    data.services.forEach((s) => {
      const cat = s.category[lang] || s.category.pt;
      if (cat) set.add(cat);
    });
    return Array.from(set);
  }, [data, lang]);

  if (loading || !data) {
    return (
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-16 animate-pulse space-y-6">
        <div className="h-10 w-56 bg-slate-100" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((k) => (
            <div key={k} className="h-60 bg-slate-100" />
          ))}
        </div>
      </div>
    );
  }

  const unitMap = new Map(data.business_units.map((u) => [u.id, u]));
  const filtered = data.services.filter((s) => {
    if (selectedCategory === 'all') return true;
    return (s.category[lang] || s.category.pt) === selectedCategory;
  });

  return (
    <div className="bg-[#F5F6F8] min-h-[70vh]">
      <section className="bg-[#101F38] text-white py-14 sm:py-16">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            {copy.services.title}
          </h1>
          <p className="mt-3 text-white/75 max-w-2xl leading-relaxed">{copy.services.subtitle}</p>
        </div>
      </section>

      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-wrap items-center gap-2 mb-8">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              selectedCategory === 'all'
                ? 'bg-[#101F38] text-white border-[#101F38]'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
            }`}
          >
            {copy.services.allCategories}
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-[#101F38] text-white border-[#101F38]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 p-10 text-sm text-slate-500">
            {copy.services.empty}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((srv) => {
              const unit = srv.unit_id ? unitMap.get(srv.unit_id) : undefined;
              const title = srv.title[lang] || srv.title.pt;
              return (
                <article key={srv.id} className="bg-white border border-slate-200 flex flex-col justify-between overflow-hidden">
                  <div>
                    {srv.image_url && (
                      <div className="aspect-16/9 border-b border-slate-100 overflow-hidden">
                        <BrandImage
                          src={srv.image_url}
                          alt={title}
                          fallbackLabel={title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="p-6">
                      <div className="text-xs text-slate-500">
                        <span>{srv.category[lang] || srv.category.pt}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-medium text-[#101F38]">
                          {copy.services.availability[srv.availability_status]}
                        </span>
                      </div>
                      <h2 className="mt-2 font-display text-lg font-bold text-[#101F38]">{title}</h2>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                        {srv.description[lang] || srv.description.pt}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                    <span>{unit ? unit.name[lang] || unit.name.pt : 'KAYONGO GROUP'}</span>
                    {srv.optional_price && (
                      <span className="font-mono tabular-nums font-semibold text-[#101F38]">
                        {srv.optional_price}
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
