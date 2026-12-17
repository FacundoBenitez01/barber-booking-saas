# Barber Booking SaaS

Sistema web de reservas para barberías, construido con React, Vite, TypeScript y Supabase.

## Requisitos

- Node.js 20.19+ o 22.12+
- Proyecto Supabase configurado con el esquema y las funciones RPC indicadas abajo.

## Desarrollo local

```bash
npm install
cp .env.example .env
npm run dev
```

Completá `.env` con la URL y la clave publishable/anon de Supabase. Nunca agregues claves `service_role` al frontend ni al repositorio.

## Producción

```bash
npm run build
npm run preview
```

Configurar en Vercel las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.

## Funcionalidad incluida

- Reservas públicas sin crear una cuenta.
- Consulta de horarios disponibles por servicio, barbero y fecha.
- Confirmación de reservas mediante RPC.
- Acceso administrativo con Supabase Auth.
- Alta inicial de la barbería, barbero, servicios y horarios.
- Listado de turnos y actualización de estado.

## Barbería piloto

- Rincón for men — Luque, Paraguay.
- Dirección: 2 de Febrero.
- Teléfono: +595 972 267 106.
- Barbero: Maxi Servin.
- Martes a sábado, 09:00–20:00.
- Corte: Gs. 50.000 / 40 minutos.
- Corte y barba: Gs. 80.000 / 60 minutos.

## Backend requerido

La aplicación utiliza las tablas `barbershops`, `services`, `employees`, `working_hours` y `appointments`, además de las funciones RPC:

- `get_public_booking_slots(p_slug, p_service_id, p_employee_id, p_date)`
- `create_public_appointment(p_slug, p_service_id, p_employee_id, p_starts_at, p_client_name, p_client_phone)`

El backend debe validar disponibilidad y solapamientos, y aplicar políticas RLS adecuadas. Las credenciales privadas nunca deben exponerse al navegador.

## Estado

Este repositorio contiene el código fuente del cliente. Antes de habilitar reservas reales, ejecutar el build y probar registro, inicio de sesión, configuración inicial, disponibilidad y creación/cancelación de turnos en el proyecto Supabase de destino.