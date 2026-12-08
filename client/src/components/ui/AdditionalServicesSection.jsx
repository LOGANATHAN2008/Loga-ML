import { ADDITIONAL_SERVICES } from '../../data/siteContent';

export default function AdditionalServicesSection({
  id = undefined,
  description = 'Optional add-ons you can pair with any website package at checkout or request anytime.',
  className = 'mt-16',
}) {
  return (
    <div id={id} className={className}>
      <h2 className="font-heading text-2xl font-bold text-slate-900 text-center mb-3">
        Additional Services
      </h2>
      <p className="text-sm text-slate-600 text-center mb-8">{description}</p>

      <div className="mx-auto max-w-3xl overflow-hidden rounded-card border border-blue-200 bg-white shadow-card">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-blue-100 bg-blue-50">
              <th scope="col" className="px-6 py-4 font-heading text-sm font-semibold text-slate-900">
                Service
              </th>
              <th
                scope="col"
                className="px-6 py-4 text-right font-heading text-sm font-semibold text-slate-900"
              >
                Price
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-blue-100">
            {ADDITIONAL_SERVICES.map((addon) => (
              <tr key={addon.id} className="hover:bg-blue-50/40">
                <td className="px-6 py-4">
                  <p className="font-heading text-sm font-semibold text-slate-900">{addon.name}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{addon.description}</p>
                </td>
                <td className="px-6 py-4 text-right align-middle">
                  <span className="inline-flex rounded-full border border-blue-200 bg-blue-50 px-3 py-1 font-heading text-sm font-bold text-blue-700 whitespace-nowrap">
                    {addon.priceLabel}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
