'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { api } from '@/lib/api';
import PriceChart from '@/components/PriceChart';

export default function ProductDetailPage() {
  const [product, setProduct] = useState(null);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [targetPrice, setTargetPrice] = useState('');
  const [alertError, setAlertError] = useState('');
  const [savingAlert, setSavingAlert] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const router = useRouter();
  const params = useParams();
  const { id } = params;

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    fetchProductDetails();
  }, [id]);

  const fetchProductDetails = async () => {
    try {
      setLoading(true);
      const [productRes, historyRes, statsRes] = await Promise.all([
        api.get(`/products/${id}`),
        api.get(`/products/${id}/history?days=30`),
        api.get(`/products/${id}/stats`),
      ]);

      setProduct(productRes.data);
      setHistory(historyRes.data);
      setStats(statsRes.data);
      setTargetPrice(productRes.data.target_price || '');
    } catch (error) {
      console.error('Failed to fetch product details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSetAlert = async (e) => {
    e.preventDefault();
    setAlertError('');

    if (!targetPrice || isNaN(targetPrice)) {
      setAlertError('Please enter a valid price');
      return;
    }

    try {
      setSavingAlert(true);
      const response = await api.patch(`/products/${id}/alert`, {
        target_price: parseInt(targetPrice, 10),
      });
      setProduct(response.data);
      setAlertError('');
    } catch (error) {
      setAlertError('Failed to set alert');
    } finally {
      setSavingAlert(false);
    }
  };

  const handleStopTracking = async () => {
    if (!confirm('Stop tracking this product?')) return;

    try {
      await api.delete(`/products/${id}`);
      router.push('/dashboard');
    } catch (error) {
      console.error('Failed to stop tracking:', error);
    }
  };

  const handleImageError = (e) => {
    // If direct image fails, try the proxy
    if (product.image_url && !e.target.src.includes('proxy')) {
      e.target.src = `http://localhost:5000/api/proxy-image?url=${encodeURIComponent(product.image_url)}`;
    } else {
      setImageError(true);
      setImageLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border border-blue-500 border-t-transparent"></div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <p className="text-white">Product not found</p>
      </div>
    );
  }

  const platformColors = {
    amazon: 'bg-orange-500',
    flipkart: 'bg-blue-500',
    meesho: 'bg-pink-500',
    myntra: 'bg-red-500',
  };

  return (
    <div className="min-h-screen bg-slate-950 p-4">
      <div className="max-w-6xl mx-auto">
        <button
          onClick={() => router.push('/dashboard')}
          className="mb-6 text-blue-500 hover:text-blue-400 flex items-center gap-2"
        >
          ← Back to Dashboard
        </button>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="md:col-span-1">
            <div className="bg-slate-900 rounded-lg border border-slate-800 p-6">
              <div className="w-full rounded mb-4 max-h-64 bg-slate-950 flex items-center justify-center overflow-hidden relative">
                {/* Loading skeleton */}
                {imageLoading && !imageError && (
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-800 to-slate-700 animate-pulse"></div>
                )}
                
                {product.image_url && !imageError ? (
                  <img
                    src={product.image_url}
                    alt={product.product_name}
                    className="w-full h-full object-contain"
                    onError={handleImageError}
                    onLoad={() => setImageLoading(false)}
                    loading="lazy"
                    crossOrigin="anonymous"
                  />
                ) : (
                  <div className="w-full h-64 flex flex-col items-center justify-center text-slate-500">
                    <svg className="w-16 h-16 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="text-sm">No Image Available</span>
                  </div>
                )}
              </div>
              <h1 className="text-2xl font-bold text-white mb-2">{product.product_name}</h1>
              <div className="flex items-center gap-2 mb-4">
                <span className={`px-3 py-1 rounded text-sm font-bold text-white ${platformColors[product.platform]}`}>
                  {product.platform.toUpperCase()}
                </span>
                {stats?.currentIsLowest && (
                  <span className="px-3 py-1 rounded text-sm font-bold bg-green-900 text-green-400">
                    ✓ Lowest Ever
                  </span>
                )}
              </div>

              <button
                onClick={handleStopTracking}
                className="w-full mt-4 px-4 py-2 bg-red-900/30 hover:bg-red-900/50 border border-red-700 text-red-400 rounded transition"
              >
                Stop Tracking
              </button>
            </div>
          </div>

          <div className="md:col-span-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-900 rounded-lg border border-slate-800 p-4">
                <p className="text-gray-400 text-sm">Current Price</p>
                <p className="text-3xl font-bold text-white">
                  ₹{product.current_price?.toLocaleString('en-IN') || 'N/A'}
                </p>
              </div>

              <div className="bg-slate-900 rounded-lg border border-slate-800 p-4">
                <p className="text-gray-400 text-sm">Lowest Ever</p>
                <p className="text-3xl font-bold text-green-400">
                  ₹{stats?.lowest?.toLocaleString('en-IN') || 'N/A'}
                </p>
              </div>

              <div className="bg-slate-900 rounded-lg border border-slate-800 p-4">
                <p className="text-gray-400 text-sm">Highest Ever</p>
                <p className="text-3xl font-bold text-red-400">
                  ₹{stats?.highest?.toLocaleString('en-IN') || 'N/A'}
                </p>
              </div>

              <div className="bg-slate-900 rounded-lg border border-slate-800 p-4">
                <p className="text-gray-400 text-sm">30-Day Avg</p>
                <p className="text-3xl font-bold text-blue-400">
                  ₹{stats?.average?.toLocaleString('en-IN') || 'N/A'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {history.length > 0 && (
          <div className="bg-slate-900 rounded-lg border border-slate-800 p-6 mb-8">
            <h2 className="text-xl font-bold text-white mb-4">30-Day Price History</h2>
            <PriceChart
              history={history}
              targetPrice={product.target_price}
              average={stats?.average}
            />
          </div>
        )}

        <div className="bg-slate-900 rounded-lg border border-slate-800 p-6">
          <h2 className="text-xl font-bold text-white mb-4">Price Alert</h2>

          <form onSubmit={handleSetAlert} className="flex gap-2 flex-col sm:flex-row">
            <input
              type="number"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              placeholder="Enter target price in ₹"
              className="px-4 py-2 bg-slate-950 border border-slate-800 rounded text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition"
            />
            <button
              type="submit"
              disabled={savingAlert}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded transition disabled:opacity-50 whitespace-nowrap"
            >
              {savingAlert ? 'Setting...' : 'Set Alert'}
            </button>
          </form>

          {alertError && (
            <div className="mt-3 p-3 bg-red-900/30 border border-red-700 rounded text-red-400 text-sm">
              {alertError}
            </div>
          )}

          {product.target_price && (
            <div className="mt-4 p-3 bg-blue-900/30 border border-blue-700 rounded text-blue-400 text-sm">
              Alert active at ₹{product.target_price.toLocaleString('en-IN')}. You'll be notified when
              price drops to this level.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
