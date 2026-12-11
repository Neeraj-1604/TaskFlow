import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell.jsx';
import PasswordField from '../components/PasswordField.jsx';
import { Magnet, StarBorder } from '../components/fx/Interactive.jsx';
import { ArrowRightIcon } from '../components/Icons.jsx';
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
        <AuthShell
            title="Welcome back"
            subtitle="Sign in to manage your projects and tasks."
            footer={
                <>
                    New here? <Link to="/register">Create an account</Link>
                </>
            }
        >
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

                <PasswordField
                    autoComplete="current-password"
                    required
                    value={form.password}
                    onChange={update('password')}
                    placeholder="••••••••"
                />

                <Magnet className="magnet-block" strength={10}>
                    <StarBorder type="submit" className="btn-star btn-block" disabled={submitting}>
                        {submitting ? 'Signing in…' : 'Sign in'}
                        {!submitting && <ArrowRightIcon size={17} className="btn-arrow" />}
                    </StarBorder>
                </Magnet>
            </form>
        </AuthShell>
    );
}
