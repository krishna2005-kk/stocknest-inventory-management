import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { Url, config } from "../Url";
import "../styles/AuditLogs.css";

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await axios.get(`${Url}/audit-logs`, {
        ...config,
        params: { page, limit: 25 },
      });
      setLogs(result.data.payload.auditLogs || []);
      setTotalPages(Math.max(1, result.data.payload.totalPages || 1));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not load activity logs.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <section className="audit-logs-page">
      <div className="audit-logs-heading">
        <div>
          <h1>Activity logs</h1>
          <p>Authenticated changes across the inventory system.</p>
        </div>
        <button type="button" onClick={fetchLogs} disabled={loading}>Refresh</button>
      </div>

      {error && <div className="audit-logs-error" role="alert">{error}</div>}
      {loading ? <p>Loading activity logs…</p> : (
        <div className="audit-logs-table-wrap">
          <table className="audit-logs-table">
            <thead>
              <tr>
                <th>Time</th><th>Actor</th><th>Role</th><th>Action</th><th>Endpoint</th><th>Status</th><th>IP</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log._id}>
                  <td>{new Date(log.createdAt).toLocaleString()}</td>
                  <td>{log.actorUsername}</td>
                  <td>{log.actorRole}</td>
                  <td>{log.method}</td>
                  <td className="audit-log-path">{log.path}</td>
                  <td>{log.statusCode}</td>
                  <td>{log.ip || "—"}</td>
                </tr>
              ))}
              {!logs.length && <tr><td colSpan="7" className="audit-logs-empty">No activity recorded yet.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      <div className="audit-logs-pagination">
        <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1 || loading}>Previous</button>
        <span>Page {page} of {totalPages}</span>
        <button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page >= totalPages || loading}>Next</button>
      </div>
    </section>
  );
};

export default AuditLogs;
