'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import ProductCard from '@/components/ProductCard';
import { api } from '@/lib/api';

export default function DashboardPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [addingProduct, setAddingProduct] = useState(false);
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await api.get('/products');
      setProducts(response.data);
    } catch (err) {
      setError('Failed to fetch products');
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!url.trim()) {
      setError('Please enter a product URL');
      return;
    }

    try {
      setAddingProduct(true);
      await api.post('/products', { url });
      setSuccess('Product added! Scraping data...');
      setUrl('');
      setTimeout(() => {
        fetchProducts();
        setSuccess('');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add product');
    } finally {
      setAddingProduct(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">Track Products</h1>
          <p className="text-gray-400">
            Add product URLs from Amazon India, Flipkart, Meesho, or Myntra
          </p>
        </div>

        <div className="bg-slate-900 rounded-lg border border-slate-800 p-6 mb-8">
          <form onSubmit={handleAddProduct} className="flex gap-2 flex-col sm:flex-row">
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste product URL here..."
              className="flex-1 px-4 py-3 bg-slate-950 border border-slate-800 rounded text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition"
              disabled={addingProduct}
            />
            <button
              type="submit"
              disabled={addingProduct}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded transition disabled:opacity-50 whitespace-nowrap"
            >
              {addingProduct ? 'Adding...' : 'Add Product'}
            </button>
          </form>

          {error && (
            <div className="mt-3 p-3 bg-red-900/30 border border-red-700 rounded text-red-400 text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="mt-3 p-3 bg-green-900/30 border border-green-700 rounded text-green-400 text-sm">
              {success}
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-40">
            <div className="animate-spin rounded-full h-8 w-8 border border-blue-500 border-t-transparent"></div>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-400 text-lg mb-4">No products tracked yet</p>
            <p className="text-gray-500">Add your first product to get started!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} onUpdate={fetchProducts} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
