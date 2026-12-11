import { createContext, useState, useContext, useEffect } from 'react';
import { useAuth } from './AuthContext';

const CartContext = createContext();
const API_URL = 'http://localhost:5157/api';

export function CartProvider({ children }) {
    const { user } = useAuth();
    const [cart, setCart] = useState([]);
    const [cartLoading, setCartLoading] = useState(false);

    const fetchCart = async () => {
        if (!user || !user.id) {
            setCart([]);
            return;
        }
        setCartLoading(true);
        try {
            const res = await fetch(`${API_URL}/cart/${user.id}`);
            const data = await res.json();
            setCart(Array.isArray(data) ? data : []);
        } catch {
            setCart([]);
        } finally {
            setCartLoading(false);
        }
    };

    useEffect(() => {
        fetchCart();
    }, [user]);

    const addToCart = async (serviceId) => {
        if (!user) return { success: false, message: 'Войдите, чтобы добавлять товары в корзину' };
        try {
            const res = await fetch(`${API_URL}/cart`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: user.id, serviceId }),
            });
            if (res.ok) await fetchCart();
            return { success: res.ok };
        } catch {
            return { success: false, message: 'Ошибка при добавлении в корзину' };
        }
    };

    const removeFromCart = async (cartItemId) => {
        try {
            const res = await fetch(`${API_URL}/cart/${cartItemId}`, { method: 'DELETE' });
            if (res.ok) await fetchCart();
        } catch (err) {
            console.error('Ошибка удаления:', err);
        }
    };

    const totalPrice = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    return (
        <CartContext.Provider value={{ cart, cartLoading, fetchCart, addToCart, removeFromCart, totalPrice }}>
            {children}
        </CartContext.Provider>
    );
}

export const useCart = () => useContext(CartContext);