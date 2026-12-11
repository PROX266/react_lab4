import { NavLink } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
    const { theme, toggleTheme } = useTheme();
    const { cart } = useCart();
    const { user, logout } = useAuth();

    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);

    return (
        <header className="navbar">
            <nav className="nav-links">
                <NavLink to="/" className={({ isActive }) => (isActive ? 'active' : '')}>
                    Каталог
                </NavLink>
                <NavLink to="/cart" className={({ isActive }) => (isActive ? 'active' : '')}>
                    Корзина ({totalCount})
                </NavLink>
                {user ? (
                    <>
                        <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'active' : '')}>
                            Кабинет
                        </NavLink>
                        <button onClick={logout} className="btn">Выйти</button>
                    </>
                ) : (
                    <NavLink to="/login" className={({ isActive }) => (isActive ? 'active' : '')}>
                        Вход
                    </NavLink>
                )}
            </nav>

            <button className="btn" onClick={toggleTheme}>
                Тема: {theme === 'light' ? '☀️ Светлая' : '🌙 Тёмная'}
            </button>
        </header>
    );
}