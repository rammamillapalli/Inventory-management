export function TransactionsTable({ transactions, onEdit, onDelete }) {
  return (
    <section className="panel">
      <div className="section-heading">
        <div>
          <h3>Recent Entries</h3>
          <p>Edit mistakes quickly and keep a clear operating history</p>
        </div>
      </div>

      <div className="table-shell">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Product</th>
              <th>Color</th>
              <th>Quantity</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((transaction) => (
              <tr key={transaction.id}>
                <td>{transaction.date}</td>
                <td>
                  <span className={`pill pill--${transaction.type}`}>{transaction.type}</span>
                </td>
                <td>{transaction.productName}</td>
                <td>{transaction.color}</td>
                <td>{transaction.quantity}</td>
                <td className="actions-cell">
                  <button className="text-button" type="button" onClick={() => onEdit(transaction)}>
                    Edit
                  </button>
                  <button
                    className="text-button text-button--danger"
                    type="button"
                    onClick={() => onDelete(transaction.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
