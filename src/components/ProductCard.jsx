import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

const API_URL = 'http://localhost:5157/api';

export default function ProductCard({ product, onReviewAdded }) {
    const { addToCart } = useCart();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [showReviews, setShowReviews] = useState(false);
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [reviewError, setReviewError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleAdd = async () => {
        if (!user) {
            navigate('/login');
            return;
        }
        await addToCart(product.id);
    };

    const handleAddReview = async (e) => {
        e.preventDefault();
        setReviewError('');
        if (!comment.trim()) {
            setReviewError('Введите текст отзыва');
            return;
        }

        setSubmitting(true);
        try {
            const res = await fetch(`${API_URL}/reviews`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    serviceId: product.id,
                    userId: user.id,
                    rating: Number(rating),
                    comment,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Ошибка отправки отзыва');

            setComment('');
            onReviewAdded();
        } catch (err) {
            setReviewError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="card">
      <span style={{ fontSize: '12px', color: '#8b5cf6', fontWeight: 'bold' }}>
        {product.category}
      </span>
            <h3 className="card-title">{product.name}</h3>
            <p style={{ fontSize: '14px', opacity: 0.8, marginBottom: '8px' }}>
                {product.description}
            </p>
            {product.durationMinutes > 0 ? (
                <p style={{ fontSize: '13px', marginBottom: '6px' }}>
                    Выполнение: {product.durationMinutes} мин.
                </p>
            ) : (
                <p style={{ fontSize: '13px', marginBottom: '6px' }}>
                    Физический товар (доставка курьером)
                </p>
            )}
            <p className="card-price">{product.price} руб.</p>

            <div className="btn-group">
                <button className="btn" onClick={handleAdd}>
                    В корзину
                </button>
                <button className="btn btn-secondary" onClick={() => setShowReviews(!showReviews)}>
                    Отзывы ({product.reviews?.length || 0})
                </button>
            </div>

            {showReviews && (
                <div style={{ marginTop: '15px', width: '100%', textAlign: 'left', borderTop: '1px solid #ccc', paddingTop: '10px' }}>
                    <h4>Отзывы:</h4>
                    {(!product.reviews || product.reviews.length === 0) ? (
                        <p style={{ fontSize: '13px', opacity: 0.7 }}>Отзывов пока нет.</p>
                    ) : (
                        product.reviews.map((rev) => (
                            <div key={rev.id} style={{ fontSize: '13px', marginBottom: '8px', padding: '6px', borderRadius: '6px', background: 'rgba(139, 92, 246, 0.1)' }}>
                                <strong>{rev.authorName}</strong> — ⭐ {rev.rating}/5
                                <p>{rev.comment}</p>
                            </div>
                        ))
                    )}

                    {user ? (
                        <form onSubmit={handleAddReview} style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '10px' }}>
                            {reviewError && <span className="error-msg" style={{ fontSize: '12px' }}>{reviewError}</span>}
                            <select value={rating} onChange={(e) => setRating(e.target.value)} style={{ padding: '4px' }}>
                                <option value={5}>Оценка: 5</option>
                                <option value={4}>Оценка: 4</option>
                                <option value={3}>Оценка: 3</option>
                                <option value={2}>Оценка: 2</option>
                                <option value={1}>Оценка: 1</option>
                            </select>
                            <input
                                type="text"
                                placeholder="Ваш отзыв..."
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                style={{ padding: '6px', borderRadius: '4px', border: '1px solid #ccc' }}
                            />
                            <button type="submit" className="btn" disabled={submitting}>
                                {submitting ? 'Сохранение...' : 'Оставить отзыв'}
                            </button>
                        </form>
                    ) : (
                        <p style={{ fontSize: '12px', marginTop: '8px', opacity: 0.7 }}>
                            Войдите в аккаунт, чтобы оставить отзыв.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}