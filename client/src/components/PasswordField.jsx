import { useState } from 'react';
import { CheckIcon, EyeIcon, EyeOffIcon } from './Icons.jsx';

// Mirrors the server's password rules so the meter tells the truth.
const RULES = [
    { id: 'length', label: '8+ characters', test: (value) => value.length >= 8 },
    { id: 'upper', label: 'Uppercase', test: (value) => /[A-Z]/.test(value) },
    { id: 'lower', label: 'Lowercase', test: (value) => /[a-z]/.test(value) },
    { id: 'number', label: 'Number', test: (value) => /\d/.test(value) },
    { id: 'special', label: 'Symbol', test: (value) => /[^A-Za-z0-9]/.test(value) },
];

// Index = number of rules passed (0–5). All five are required to register.
const LEVELS = ['Too weak', 'Too weak', 'Weak', 'Getting there', 'Almost there', 'Strong — good to go'];

export default function PasswordField({ label = 'Password', value, onChange, showStrength = false, ...inputProps }) {
    const [visible, setVisible] = useState(false);
    const passed = RULES.filter((rule) => rule.test(value)).length;

    return (
        <label className="field">
            <span>{label}</span>
            <span className="password-wrap">
                <input
                    type={visible ? 'text' : 'password'}
                    value={value}
                    onChange={onChange}
                    {...inputProps}
                />
                <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setVisible((current) => !current)}
                    aria-label={visible ? 'Hide password' : 'Show password'}
                    title={visible ? 'Hide password' : 'Show password'}
                >
                    {visible ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                </button>
            </span>

            {showStrength && (
                <span className="strength" data-level={value ? passed : 0}>
                    <span className="strength-bars" aria-hidden="true">
                        {RULES.map((rule, index) => (
                            <i key={rule.id} className={index < passed ? 'on' : ''} />
                        ))}
                    </span>
                    <span className="strength-label">{value ? LEVELS[passed] : 'Use a mix of everything'}</span>
                    <span className="strength-rules">
                        {RULES.map((rule) => {
                            const ok = rule.test(value);
                            return (
                                <span key={rule.id} className={`strength-rule${ok ? ' ok' : ''}`}>
                                    <CheckIcon size={11} />
                                    {rule.label}
                                </span>
                            );
                        })}
                    </span>
                </span>
            )}
        </label>
    );
}
