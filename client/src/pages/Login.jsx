import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext.jsx';

export default function Login() {
    const { user, login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [form, setForm] = useState({ email: '', password: '' });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    if (user) return <Navigate to="/" replace />;

    const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            await login(form);
            navigate(location.state?.from || '/', { replace: true });
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="auth-shell">
            <div className="auth-card">
                <div className="auth-brand">
                    <span className="brand-mark">TF</span>
                    <h1>TaskFlow</h1>
                </div>
                <p className="auth-subtitle">Sign in to manage your projects and tasks.</p>

                {error && <div className="banner banner-error">{error}</div>}

                <form onSubmit={handleSubmit} className="stack">
                    <label className="field">
                        <span>Email</span>
                        <input
                            type="email"
                            autoComplete="email"
                            required
                            value={form.email}
                            onChange={update('email')}
                            placeholder="you@example.com"
                        />
                    </label>

                    <label className="field">
                        <span>Password</span>
                        <input
                            type="password"
                            autoComplete="current-password"
                            required
                            value={form.password}
                            onChange={update('password')}
                            placeholder="••••••••"
                        />
                    </label>

                    <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                        {submitting ? 'Signing in…' : 'Sign in'}
                    </button>
                </form>

                <p className="auth-footer">
                    New here? <Link to="/register">Create an account</Link>
                </p>
            </div>
        </div>
    );
}
