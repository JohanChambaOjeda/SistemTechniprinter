'use client';
import { useEffect, useState } from 'react';
import api from '@/lib/api';
import type { Product } from '@/types';

export default function ProductosPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch]     = useState('');
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    const delay = setTimeout(() => {
      api.get('/products', { params: { search, limit: 50 } })
        .then(r => setProducts(r.data.data))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(delay);
  }, [search]);

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Productos</h1>
        <input
          type="text"
          placeholder="Buscar por nombre o SKU..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
      </div>

      {loading ? (
        <p className="text-gray-400">Cargando productos...</p>
      ) : (
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">SKU</th>
                <th className="px-4 py-3 text-left">Nombre</th>
                <th className="px-4 py-3 text-left">Marca</th>
                <th className="px-4 py-3 text-left">Categoría</th>
                <th className="px-4 py-3 text-right">Precio</th>
                <th className="px-4 py-3 text-right">Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {products.map(p => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-gray-500">{p.sku}</td>
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-gray-500">{p.brand || '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{p.category || '—'}</td>
                  <td className="px-4 py-3 text-right font-medium">${Number(p.price).toFixed(2)}</td>
                  <td className={`px-4 py-3 text-right font-semibold ${p.stock <= p.min_stock ? 'text-red-600' : 'text-green-600'}`}>
                    {p.stock}
                  </td>
                </tr>
              ))}
              {!products.length && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No se encontraron productos.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
