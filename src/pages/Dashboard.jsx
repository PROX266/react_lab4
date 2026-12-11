import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = 'http://localhost:5157/api';

export default function Dashboard() {
    const { user, updateUserLocal } = useAuth();
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);

    const [fullName, setFullName] = useState(user?.fullName || '');
    const [email, setEmail] = useState(user?.email || '');
    const [phone, setPhone] = useState(user?.phone || '');
    const [defaultAddress, setDefaultAddress] = useState(user?.defaultAddress || '');
    const [profileMsg, setProfileMsg] = useState('');

    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [passMsg, setPassMsg] = useState('');

    useEffect(() => {
        if (!user || !user.id) {
            setLoading(false);
            return;
        }
        fetch(`${API_URL}/appointments/${user.id}`)
            .then((res) => res.json())
            .then((data) => {
                setAppointments(Array.isArray(data) ? data : []);
                setLoading(false);
            })
            .catch(() => setLoading(false));
    }, [user]);

    if (!user) return <Navigate to="/login" replace />;

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setProfileMsg('');
        try {
            const res = await fetch(`${API_URL}/profile/${user.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fullName, email, phone, defaultAddress }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Ошибка сохранения');

            updateUserLocal(data);
            setProfileMsg('✅ Профиль успешно обновлён!');
        } catch (err) {
            setProfileMsg(`❌ ${err.message}`);
        }
    };

    // Смена пароля
    const handleChangePassword = async (e) => {
        e.preventDefault();
        setPassMsg('');
        if (newPassword.length < 4) {
            setPassMsg('❌ Новый пароль должен быть от 4 символов');
            return;
        }
        try {
            const res = await fetch(`${API_URL}/profile/${user.id}/password`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ oldPassword, newPassword }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Ошибка смены пароля');

            setOldPassword('');
            setNewPassword('');
            setPassMsg('✅ Пароль успешно изменён!');
        } catch (err) {
            setPassMsg(`❌ ${err.message}`);
        }
    };

    return (
        <div className="container">
            <h2>Личный кабинет</h2>

            <h3 style={{ marginTop: '20px', marginBottom: '10px' }}>Ваши заказы:</h3>
            {loading ? (
                <p>⏳ Загрузка заказов...</p>
            ) : appointments.length === 0 ? (
                <p>У вас пока нет оформленных заказов.</p>
            ) : (
                <div className="cart-list">
                    {appointments.map((app) => (
                        <div key={app.id} className="cart-item" style={{ flexWrap: 'wrap', gap: '10px' }}>
                            <div>
                                <strong>{app.serviceName}</strong> ({app.quantity} шт.) — {app.total} руб.
                                <div style={{ fontSize: '13px', opacity: 0.8 }}>
                                    Адрес: {app.deliveryAddress} | Дата доставки: {app.deliveryDate}
                                </div>
                            </div>
                            <span style={{ color: '#8b5cf6', fontWeight: 'bold' }}>{app.status}</span>
                        </div>
                    ))}
                </div>
            )}

            <div style={{ display: 'flex', gap: '24px', marginTop: '30px', flexWrap: 'wrap' }}>
                <form onSubmit={handleSaveProfile} className="login-container" style={{ flex: 1, minWidth: '280px' }}>
                    <h3>Редактирование профиля</h3>
                    {profileMsg && <p style={{ marginTop: '8px' }}>{profileMsg}</p>}
                    <div className="login-form">
                        <input type="text" placeholder="ФИО" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                        <input type="tel" placeholder="Телефон" value={phone} onChange={(e) => setPhone(e.target.value)} />
                        <input type="text" placeholder="Адрес по умолчанию" value={defaultAddress} onChange={(e) => setDefaultAddress(e.target.value)} />
                        <button type="submit" className="btn">Сохранить профиль</button>
                    </div>
                </form>

                <form onSubmit={handleChangePassword} className="login-container" style={{ flex: 1, minWidth: '280px' }}>
                    <h3>Изменение пароля</h3>
                    {passMsg && <p style={{ marginTop: '8px' }}>{passMsg}</p>}
                    <div className="login-form">
                        <input type="password" placeholder="Текущий пароль" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} required />
                        <input type="password" placeholder="Новый пароль (от 4 символов)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
                        <button type="submit" className="btn btn-secondary">Сменить пароль</button>
                    </div>
                </form>
            </div>
        </div>
    );
}