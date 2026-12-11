import { useState, useEffect } from 'react';
import ProductCard from '../components/ProductCard';

const API_URL = 'http://localhost:5157/api';

export default function Catalog() {
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [category, setCategory] = useState('Все');
    const [maxPrice, setMaxPrice] = useState('');

    const loadServices = () => {
        setLoading(true);
        setError('');
        const params = new URLSearchParams();
        if (category !== 'Все') params.append('category', category);
        if (maxPrice) params.append('maxPrice', maxPrice);

        fetch(`${API_URL}/services?${params.toString()}`)
            .then((res) => {
                if (!res.ok) throw new Error('Ошибка загрузки каталога услуг');
                return res.json();
            })
            .then((data) => {
                setServices(Array.isArray(data) ? data : []);
                setLoading(false);
            })
            .catch((err) => {
                setError(err.message);
                setLoading(false);
            });
    };

    useEffect(() => {
        loadServices();
    }, [category, maxPrice]);

    return (
        <div className="container">
            <h2>Каталог услуг</h2>

            {/* Панель фильтрации */}
            <div style={{ display: 'flex', gap: '15px', margin: '15px 0', flexWrap: 'wrap' }}>
                <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ padding: '8px', borderRadius: '6px' }}>
                    <option value="Все">Все категории</option>
                    <option value="Ключи">Ключи</option>
                    <option value="Гифты">Гифты</option>
                    <option value="Пополнение">Пополнение</option>
                    <option value="Коллекционные издания">Коллекционные издания</option>
                    <option value="Фигурки">Фигурки</option>
                </select>

                <input
                    type="number"
                    placeholder="Макс. цена (руб.)"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    style={{ padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }}
                />
            </div>

            {loading && <h3>⏳ Загрузка услуг с сервера...</h3>}
            {error && <h3 className="error-msg">❌ {error}</h3>}

            {!loading && !error && (
                <div className="catalog-grid">
                    {services.map((service) => (
                        <ProductCard key={service.id} product={service} onReviewAdded={loadServices} />
                    ))}
                </div>
            )}
        </div>
    );
}