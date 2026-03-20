import { useState } from "react";

export function LoginForm({ onSubmit, busy, error }) {
  const [form, setForm] = useState({
    email: "admin@raghuramayya.com",
    password: "ChangeMe123!"
  });

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    await onSubmit(form);
  }

  return (
    <div className="login-shell">
      <section className="login-card">
        <span className="eyebrow">Company Access</span>
        <h1>Raghu Ramayya Industries</h1>
        <p>Sign in to manage production, deliveries, stock, and reports across the company.</p>

        <form className="login-form" onSubmit={handleSubmit}>
          <label>
            <span>Email</span>
            <input name="email" type="email" value={form.email} onChange={handleChange} required />
          </label>

          <label>
            <span>Password</span>
            <input name="password" type="password" value={form.password} onChange={handleChange} required />
          </label>

          {error ? <div className="banner banner--error">{error}</div> : null}

          <button className="primary-button" type="submit" disabled={busy}>
            {busy ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </section>
    </div>
  );
}
