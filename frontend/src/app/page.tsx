import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-primary-900 text-white">
      <h1 className="text-4xl font-bold mb-2">Techniprinter</h1>
      <p className="text-primary-100 mb-8">Sistema de Inventario y Ventas de Repuestos</p>
      <div className="flex gap-4">
        <Link
          href="/login"
          className="px-6 py-3 bg-primary-500 hover:bg-primary-600 rounded-lg font-semibold transition"
        >
          Iniciar Sesión
        </Link>
        <Link
          href="/catalogo"
          className="px-6 py-3 border border-white hover:bg-white hover:text-primary-900 rounded-lg font-semibold transition"
        >
          Ver Catálogo
        </Link>
      </div>
    </main>
  );
}
