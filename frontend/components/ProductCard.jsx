'use client';

import Link from 'next/link';
import { useState } from 'react';

export default function ProductCard({ product, onUpdate }) {
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  
  const platformColors = {
    amazon: 'bg-orange-500',
    flipkart: 'bg-blue-500',
    meesho: 'bg-pink-500',
    myntra: 'bg-red-500',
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

  return (
    <Link href={`/products/${product._id}`}>
      <div className="bg-slate-900 rounded-lg border border-slate-800 overflow-hidden hover:border-blue-700 transition cursor-pointer h-full">
        <div className="aspect-square bg-slate-950 overflow-hidden flex items-center justify-center relative">
          {/* Loading skeleton */}
          {imageLoading && !imageError && (
            <div className="absolute inset-0 bg-gradient-to-r from-slate-800 to-slate-700 animate-pulse"></div>
          )}
          
          {product.image_url && !imageError ? (
            <img
              src={product.image_url}
              alt={product.product_name}
              className="w-full h-full object-contain hover:scale-105 transition bg-white"
              onError={handleImageError}
              onLoad={() => setImageLoading(false)}
              loading="lazy"
              crossOrigin="anonymous"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900 text-slate-500">
              <svg className="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="text-sm">No Image</span>
            </div>
          )}
        </div>

        <div className="p-4">
          <div className="mb-3">
            <span className={`inline-block px-2 py-1 rounded text-xs font-bold text-white ${platformColors[product.platform]}`}>
              {product.platform.toUpperCase()}
            </span>
            {product.current_price === product.lowest_ever && product.current_price && (
              <span className="ml-2 inline-block px-2 py-1 bg-green-900 text-green-400 rounded text-xs font-bold">
                ✓ Lowest
              </span>
            )}
          </div>

          <h3 className="text-white font-semibold mb-2 line-clamp-2">
            {product.product_name}
          </h3>

          <div className="flex justify-between items-end">
            <div>
              <p className="text-gray-400 text-xs">Current Price</p>
              <p className="text-2xl font-bold text-white">
                ₹{product.current_price?.toLocaleString('en-IN') || 'N/A'}
              </p>
            </div>

            {product.lowest_ever && (
              <div className="text-right">
                <p className="text-gray-400 text-xs">Lowest</p>
                <p className="text-green-400 font-semibold">
                  ₹{product.lowest_ever.toLocaleString('en-IN')}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
