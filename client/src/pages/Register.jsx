import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell.jsx';
import PasswordField from '../components/PasswordField.jsx';
import { Magnet, StarBorder } from '../components/fx/Interactive.jsx';
import { ArrowRightIcon } from '../components/Icons.jsx';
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
        <AuthShell
            title="Create your account"
            subtitle="Start organizing work with your team in a couple of minutes."
            footer={
                <>
                    Already have an account? <Link to="/login">Sign in</Link>
                </>
            }
        >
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

                <PasswordField
                    autoComplete="new-password"
                    required
                    minLength={8}
                    maxLength={128}
                    value={form.password}
                    onChange={update('password')}
                    placeholder="At least 8 characters"
                    showStrength
                />

                <Magnet className="magnet-block" strength={10}>
                    <StarBorder type="submit" className="btn-star btn-block" disabled={submitting}>
                        {submitting ? 'Creating account…' : 'Create account'}
                        {!submitting && <ArrowRightIcon size={17} className="btn-arrow" />}
                    </StarBorder>
                </Magnet>
            </form>
        </AuthShell>
    );
}
