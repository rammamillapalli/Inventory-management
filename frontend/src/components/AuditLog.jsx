export function AuditLog({ rows }) {
  return (
    <section className="panel">
      <div className="section-heading">
        <div>
          <h3>Audit Log</h3>
          <p>Recent changes made by staff for accountability and traceability</p>
        </div>
      </div>

      <div className="audit-list">
        {rows.length ? (
          rows.map((row) => (
            <div className="audit-item" key={row.id}>
              <strong>{row.actorName}</strong>
              <span>{row.action} {row.entityType}</span>
              <small>{new Date(row.createdAt).toLocaleString()}</small>
            </div>
          ))
        ) : (
          <div className="empty-state">No audit activity yet.</div>
        )}
      </div>
    </section>
  );
}
