import { useEffect, useState } from "react";

const emptyForm = {
  date: new Date().toISOString().slice(0, 10),
  productId: "",
  color: "",
  quantity: "",
  notes: "",
  type: "production"
};

export function TransactionForm({
  title,
  type,
  products,
  colors,
  onSubmit,
  editingTransaction,
  onCancelEdit
}) {
  const [form, setForm] = useState({ ...emptyForm, type });

  useEffect(() => {
    if (editingTransaction && editingTransaction.type === type) {
      setForm({
        date: editingTransaction.date,
        productId: editingTransaction.productId,
        color: editingTransaction.color,
        quantity: String(editingTransaction.quantity),
        notes: editingTransaction.notes ?? "",
        type
      });
      return;
    }

    setForm({ ...emptyForm, type });
  }, [editingTransaction, type]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    await onSubmit(form);
    setForm({ ...emptyForm, type });
  }

  const isEditing = Boolean(editingTransaction && editingTransaction.type === type);

  return (
    <form className="panel form-card" onSubmit={handleSubmit}>
      <div className="section-heading">
        <div>
          <h3>{title}</h3>
          <p>{isEditing ? "Update an existing entry" : "Record a new inventory movement"}</p>
        </div>
        {isEditing ? (
          <button className="ghost-button" type="button" onClick={onCancelEdit}>Cancel edit</button>
        ) : null}
      </div>

      <label>
        <span>Date</span>
        <input name="date" type="date" value={form.date} onChange={handleChange} required />
      </label>

      <label>
        <span>Product</span>
        <select name="productId" value={form.productId} onChange={handleChange} required>
          <option value="">Select product</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>{product.name} ({product.category})</option>
          ))}
        </select>
      </label>

      <label>
        <span>Color</span>
        <select name="color" value={form.color} onChange={handleChange} required>
          <option value="">Select color</option>
          {colors.map((color) => (
            <option key={color} value={color}>{color}</option>
          ))}
        </select>
      </label>

      <label>
        <span>Quantity</span>
        <input min="1" name="quantity" inputMode="numeric" type="number" value={form.quantity} onChange={handleChange} required />
      </label>

      <label>
        <span>Notes</span>
        <input name="notes" type="text" value={form.notes} onChange={handleChange} placeholder="Driver, site name, or remarks" />
      </label>

      <button className={`primary-button primary-button--${type}`} type="submit">
        {isEditing ? "Update entry" : type === "production" ? "Save production" : "Save delivery"}
      </button>
    </form>
  );
}
