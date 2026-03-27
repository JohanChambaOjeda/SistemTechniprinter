'use client';
import Link from 'next/link';

const sections = [
  { href: '/dashboard/productos', label: 'Productos', icon: '🔧', desc: 'Gestionar inventario de repuestos' },
  { href: '/dashboard/ordenes',   label: 'Órdenes',   icon: '📦', desc: 'Ver y gestionar pedidos' },
  { href: '/dashboard/facturas',  label: 'Facturas',  icon: '🧾', desc: 'Cargar y consultar facturas PDF' },
  { href: '/dashboard/usuarios',  label: 'Usuarios',  icon: '👥', desc: 'Gestionar cuentas y roles' },
];

export default function DashboardPage() {
  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Panel de Control</h1>
      <p className="text-gray-500 mb-8">Bienvenido al sistema Techniprinter</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {sections.map(s => (
          <Link
            key={s.href}
            href={s.href}
            className="bg-white rounded-xl shadow hover:shadow-md border border-gray-100 p-6 flex flex-col gap-2 transition"
          >
            <span className="text-3xl">{s.icon}</span>
            <span className="font-semibold text-gray-900">{s.label}</span>
            <span className="text-sm text-gray-500">{s.desc}</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
