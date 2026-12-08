import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../context/AuthContext';
import { fetchAdminAuditLogs } from '../../../services/api';
import { formatIST } from '../../../utils/format';
import DataTable from '../ui/DataTable';
import StatusBadge from '../ui/StatusBadge';

export default function AdminAuditLogPanel() {
  const { getToken } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getToken()
      .then((token) => fetchAdminAuditLogs({ limit: 50 }, token))
      .then((res) => {
        if (active) setLogs(res.data || []);
      })
      .catch((err) => toast.error(err.message || 'Unable to load audit logs.'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [getToken]);

  if (loading) {
    return <div className="h-64 rounded-card border border-blue-200 bg-white animate-pulse" />;
  }

  return (
    <div className="space-y-4">
      <div className="rounded-card border border-blue-200 bg-white p-5 shadow-card">
        <h2 className="font-heading text-lg font-bold text-slate-900">Admin Audit Log</h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Read-only trail of settings changes, role promotions, booking updates, and refunds recorded on the server.
        </p>
      </div>

      <DataTable
        rows={logs}
        csvFilename="loga-ml-audit-logs.csv"
        searchPlaceholder="Search actor, action, target..."
        columns={[
          {
            key: 'at',
            label: 'Time (IST)',
            render: (r) => <span className="text-[11px] text-slate-600">{r.at ? formatIST(r.at) : '-'}</span>,
          },
          {
            key: 'actorName',
            label: 'Admin',
            render: (r) => (
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-900">{r.actorName}</span>
                <StatusBadge status={r.actorRole} />
              </div>
            ),
          },
          {
            key: 'action',
            label: 'Action',
            render: (r) => <span className="font-mono text-[11px] text-blue-700">{r.action}</span>,
          },
          {
            key: 'target',
            label: 'Target',
            render: (r) => (
              <span className="text-[11px] text-slate-700">
                {r.target} / {r.targetId}
              </span>
            ),
          },
          {
            key: 'details',
            label: 'Details',
            sortable: false,
            accessor: (r) => (r.details ? JSON.stringify(r.details) : ''),
            render: (r) => (
              <span className="font-mono text-[10px] text-slate-500 line-clamp-1 max-w-[220px]">
                {r.details ? JSON.stringify(r.details) : '-'}
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}
