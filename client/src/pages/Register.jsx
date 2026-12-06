import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext.jsx';

export default function Register() {
    const { user, register } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ name: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    if (user) return <Navigate to="/" replace />;

    const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            await register(form);
            navigate('/', { replace: true });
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
                    <h1>Create account</h1>
                </div>
                <p className="auth-subtitle">Start organizing work with your team.</p>

                {error && <div className="banner banner-error">{error}</div>}

                <form onSubmit={handleSubmit} className="stack">
                    <label className="field">
                        <span>Name</span>
                        <input
                            type="text"
                            autoComplete="name"
                            required
                            minLength={2}
                            maxLength={100}
                            value={form.name}
                            onChange={update('name')}
                            placeholder="Neeraj"
                        />
                    </label>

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
                            autoComplete="new-password"
                            required
                            minLength={8}
                            maxLength={128}
                            value={form.password}
                            onChange={update('password')}
                            placeholder="At least 8 characters"
                        />
                        <small className="hint">
                            Must include uppercase, lowercase, a number and a special character.
                        </small>
                    </label>

                    <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
                        {submitting ? 'Creating account…' : 'Create account'}
                    </button>
                </form>

                <p className="auth-footer">
                    Already have an account? <Link to="/login">Sign in</Link>
                </p>
            </div>
        </div>
    );
}
