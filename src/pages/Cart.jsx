import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

const API_URL = 'http://localhost:5157/api';

export default function Cart() {
    const { cart, cartLoading, fetchCart, removeFromCart, totalPrice } = useCart();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [deliveryAddress, setDeliveryAddress] = useState(user?.defaultAddress || '');
    const [deliveryDate, setDeliveryDate] = useState('');
    const [steamLink, setSteamLink] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const today = new Date().toISOString().split('T')[0];

    const needsPhysicalDelivery = cart.some(
        (item) => item.category === 'Коллекционные издания' || item.category === 'Фигурки'
    );
    const hasSteamGift = cart.some((item) => item.category === 'Гифты');

    const handleCheckout = async (e) => {
        e.preventDefault();
        setError('');

        if (needsPhysicalDelivery) {
            if (!deliveryAddress.trim()) {
                setError('Укажите адрес доставки для физических товаров');
                return;
            }
            if (!deliveryDate) {
                setError('Выберите дату доставки');
                return;
            }
            if (deliveryDate < today) {
                setError('Дата доставки не может быть меньше текущей даты!');
                return;
            }
        }

        if (hasSteamGift && !steamLink.trim()) {
            setError('Укажите ссылку на профиль Steam или код быстрого приглашения!');
            return;
        }

        setLoading(true);
        try {
            const res = await fetch(`${API_URL}/checkout`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: user.id,
                    deliveryAddress: needsPhysicalDelivery ? deliveryAddress : '',
                    deliveryDate: needsPhysicalDelivery ? deliveryDate : '',
                    steamLink: hasSteamGift ? steamLink : '',
                }),
            });

            const text = await res.text();
            const data = text ? JSON.parse(text) : {};
            if (!res.ok) throw new Error(data.message || 'Ошибка оформления заказа');

            await fetchCart();
            navigate('/dashboard');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    if (!user) {
        return (
            <div className="container">
                <h2>Корзина доступна только авторизованным пользователям</h2>
                <Link to="/login" className="btn" style={{ display: 'inline-block', marginTop: '15px', textDecoration: 'none' }}>
                    Войти в аккаунт
                </Link>
            </div>
        );
    }

    if (cartLoading) return <div className="container"><h3>Загрузка корзины...</h3></div>;

    if (cart.length === 0) {
        return (
            <div className="container">
                <h2>Ваша корзина пуста</h2>
                <Link to="/" className="btn" style={{ display: 'inline-block', marginTop: '15px', textDecoration: 'none' }}>
                    Перейти в каталог
                </Link>
            </div>
        );
    }

    return (
        <div className="container">
            <h2>Ваша корзина</h2>
            {error && <div className="error-msg" style={{ marginBottom: '10px' }}>❌ {error}</div>}

            <div className="cart-list">
                {cart.map((item) => (
                    <div key={item.id} className="cart-item">
                        <div>
                            <span>{item.serviceName}</span>
                            <span style={{ fontSize: '12px', color: '#8b5cf6', marginLeft: '8px' }}>({item.category})</span>
                        </div>
                        <span>{item.quantity} шт. × {item.price} руб. = {item.quantity * item.price} руб.</span>
                        <button className="btn btn-delete" onClick={() => removeFromCart(item.id)}>
                            Удалить
                        </button>
                    </div>
                ))}
            </div>

            <div className="cart-total">
                <h3>Итого: {totalPrice} руб.</h3>
            </div>

            <form onSubmit={handleCheckout} className="login-container" style={{ marginTop: '25px', maxWidth: '500px' }}>
                <h3>Оформление заказа</h3>
                <div className="login-form">
                    {hasSteamGift && (
                        <>
                            <p style={{ fontSize: '13px', opacity: 0.85 }}>
                                В заказе есть Steam гифт. Укажите ссылку на профиль или быстрое приглашение в друзья Steam:
                            </p>
                            <input
                                type="text"
                                placeholder="https://steamcommunity.com/id/... или ссылка-приглашение"
                                value={steamLink}
                                onChange={(e) => setSteamLink(e.target.value)}
                            />
                        </>
                    )}

                    {needsPhysicalDelivery && (
                        <>
                            <p style={{ fontSize: '13px', opacity: 0.85 }}>
                                В заказе есть коллекционные издания или фигурки. Укажите адрес и дату курьерской доставки:
                            </p>
                            <input
                                type="text"
                                placeholder="Адрес доставки"
                                value={deliveryAddress}
                                onChange={(e) => setDeliveryAddress(e.target.value)}
                            />
                            <label style={{ fontSize: '14px' }}>
                                Дата доставки:
                                <input
                                    type="date"
                                    value={deliveryDate}
                                    onChange={(e) => setDeliveryDate(e.target.value)}
                                    style={{ width: '100%', marginTop: '5px' }}
                                />
                            </label>
                        </>
                    )}

                    {!needsPhysicalDelivery && !hasSteamGift && (
                        <p style={{ fontSize: '14px', opacity: 0.85 }}>
                            ⚡ В корзине только цифровые ключи / пополнение — они будут доставлены мгновенно на ваш Email (<strong>{user.email}</strong>).
                        </p>
                    )}

                    <button type="submit" className="btn btn-secondary" disabled={loading}>
                        {loading ? 'Оформление...' : 'Оформить заказ'}
                    </button>
                </div>
            </form>
        </div>
    );
}