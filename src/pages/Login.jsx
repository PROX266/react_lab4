import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
    const [isRegistering, setIsRegistering] = useState(false);

    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [phone, setPhone] = useState('');

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { login, register } = useAuth();
    const navigate = useNavigate();

    const validate = () => {
        if (isRegistering && !fullName.trim()) {
            return 'Введите полное имя (ФИО)';
        }
        if (!email.trim() || !email.includes('@')) {
            return 'Введите корректный Email';
        }
        if (password.length < 4) {
            return 'Пароль должен содержать минимум 4 символа';
        }
        if (isRegistering && phone.trim().length < 6) {
            return 'Введите корректный номер телефона';
        }
        return '';
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        const validationError = validate();
        if (validationError) {
            setError(validationError);
            return;
        }

        setLoading(true);
        const res = isRegistering
            ? await register(fullName, email, password, phone)
            : await login(email, password);
        setLoading(false);

        if (res.success) {
            navigate('/dashboard');
        } else {
            setError(res.message);
        }
    };

    return (
        <div className="container login-container">
            <h2>{isRegistering ? 'Регистрация' : 'Авторизация'}</h2>
            {error && <div className="error-msg">{error}</div>}

            <form onSubmit={handleSubmit} className="login-form" noValidate>
                {isRegistering && (
                    <>
                        <input
                            type="text"
                            placeholder="Полное имя (ФИО)"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                        />
                        <input
                            type="tel"
                            placeholder="Телефон (+7...)"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                        />
                    </>
                )}

                <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
                <input
                    type="password"
                    placeholder="Пароль (от 4 символов)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />

                <button type="submit" className="btn" disabled={loading}>
                    {loading ? 'Отправка...' : isRegistering ? 'Зарегистрироваться' : 'Войти'}
                </button>
            </form>

            <button
                type="button"
                className="toggle-auth-btn"
                onClick={() => { setIsRegistering(!isRegistering); setError(''); }}
            >
                {isRegistering ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться'}
            </button>
        </div>
    );
}