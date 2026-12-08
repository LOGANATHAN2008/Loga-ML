import { ArrowDown, ArrowUp, Columns3, Download, Search } from 'lucide-react';
import { useMemo, useState } from 'react';

export default function DataTable({
  rows = [],
  columns = [],
  getRowId = (row) => row.id,
  searchPlaceholder = 'Search records...',
  filterOptions = [],
  filterField = 'status',
  pageSize = 10,
  csvFilename = 'export.csv',
  bulkActions = null,
  emptyText = 'No matching records found.',
}) {
  const [search, setSearch] = useState('');
  const [filterValue, setFilterValue] = useState('all');
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [hiddenCols, setHiddenCols] = useState(() => new Set());
  const [colMenuOpen, setColMenuOpen] = useState(false);

  const visibleColumns = useMemo(
    () => columns.filter((col) => !hiddenCols.has(col.key)),
    [columns, hiddenCols]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (filterOptions.length > 0 && filterValue !== 'all' && row[filterField] !== filterValue) {
        return false;
      }
      if (!q) return true;
      return visibleColumns.some((col) => {
        const val = col.accessor ? col.accessor(row) : row[col.key];
        return String(val ?? '').toLowerCase().includes(q);
      });
    });
  }, [rows, search, filterValue, filterOptions, filterField, visibleColumns]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const col = columns.find((c) => c.key === sortKey);
    return [...filtered].sort((a, b) => {
      const va = col?.accessor ? col.accessor(a) : a[sortKey];
      const vb = col?.accessor ? col.accessor(b) : b[sortKey];
      const cmp = String(va ?? '').localeCompare(String(vb ?? ''), undefined, { numeric: true });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const toggleSelectAll = () => {
    const pageIds = pagedRows.map(getRowId);
    const allSelected = pageIds.every((id) => selectedIds.has(id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) pageIds.forEach((id) => next.delete(id));
      else pageIds.forEach((id) => next.add(id));
      return next;
    });
  };

  const toggleRowSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const exportCsv = () => {
    const header = visibleColumns.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(',');
    const body = sorted.map((row) =>
      visibleColumns
        .map((c) => {
          const val = c.accessor ? c.accessor(row) : row[c.key];
          return `"${String(val ?? '').replace(/"/g, '""')}"`;
        })
        .join(',')
    );
    const blob = new Blob([[header, ...body].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = csvFilename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
          <div className="relative flex-1 max-w-xs">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={searchPlaceholder}
              className="min-h-[38px] w-full rounded-btn border border-blue-200 bg-white pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          {filterOptions.length > 0 && (
            <select
              aria-label="Filter rows"
              value={filterValue}
              onChange={(e) => {
                setFilterValue(e.target.value);
                setPage(1);
              }}
              className="min-h-[38px] rounded-btn border border-blue-200 bg-white px-3 text-xs text-slate-900"
            >
              <option value="all">All</option>
              {filterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.size > 0 && bulkActions && bulkActions(Array.from(selectedIds))}

          <div className="relative">
            <button
              type="button"
              onClick={() => setColMenuOpen((o) => !o)}
              className="btn-gold-outline min-h-[38px] px-3 py-1.5 text-xs gap-1.5"
            >
              <Columns3 size={14} />
              <span>Columns</span>
            </button>
            {colMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-blue-200 bg-white p-2 shadow-xl z-20 space-y-1">
                {columns.map((col) => (
                  <label
                    key={col.key}
                    className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs text-slate-700 hover:bg-blue-50"
                  >
                    <input
                      type="checkbox"
                      checked={!hiddenCols.has(col.key)}
                      onChange={() =>
                        setHiddenCols((prev) => {
                          const next = new Set(prev);
                          if (next.has(col.key)) next.delete(col.key);
                          else next.add(col.key);
                          return next;
                        })
                      }
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <span>{col.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={exportCsv}
            className="btn-gold-outline min-h-[38px] px-3 py-1.5 text-xs gap-1.5"
          >
            <Download size={14} />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {pagedRows.length === 0 ? (
        <div className="rounded-card border border-blue-200 bg-white p-8 text-center text-xs text-slate-500">
          {emptyText}
        </div>
      ) : (
        <>
          {/* Mobile Cards View */}
          <div className="space-y-3 md:hidden">
            {pagedRows.map((row) => {
              const id = getRowId(row);
              return (
                <div key={id} className="rounded-card border border-blue-200 bg-white p-4 space-y-2 shadow-card">
                  {visibleColumns.map((col) => (
                    <div key={col.key} className="flex items-start justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-500">{col.label}:</span>
                      <span className="text-right text-slate-900">
                        {col.render ? col.render(row) : row[col.key]}
                      </span>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-card border border-blue-200 bg-white shadow-card">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-blue-100 bg-blue-50 text-[11px] uppercase text-blue-700">
                  {bulkActions && (
                    <th className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        checked={pagedRows.length > 0 && pagedRows.every((r) => selectedIds.has(getRowId(r)))}
                        onChange={toggleSelectAll}
                        aria-label="Select all rows on page"
                      />
                    </th>
                  )}
                  {visibleColumns.map((col) => (
                    <th key={col.key} className="px-4 py-3 font-semibold">
                      {col.sortable !== false ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(col.key)}
                          className="inline-flex items-center gap-1 hover:text-blue-900"
                        >
                          <span>{col.label}</span>
                          {sortKey === col.key &&
                            (sortDir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                        </button>
                      ) : (
                        col.label
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-100">
                {pagedRows.map((row) => {
                  const id = getRowId(row);
                  return (
                    <tr key={id} className="hover:bg-blue-50/40">
                      {bulkActions && (
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(id)}
                            onChange={() => toggleRowSelect(id)}
                            aria-label={`Select row ${id}`}
                          />
                        </td>
                      )}
                      {visibleColumns.map((col) => (
                        <td key={col.key} className="px-4 py-3 text-slate-700">
                          {col.render ? col.render(row) : row[col.key]}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
              <span>
                Page {safePage} of {totalPages} ({sorted.length} records)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="btn-gold-outline min-h-[34px] px-3 py-1 text-xs disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="btn-gold-outline min-h-[34px] px-3 py-1 text-xs disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
