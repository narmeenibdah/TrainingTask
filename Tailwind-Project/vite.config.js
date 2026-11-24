import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const entry = (path) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  plugins: [tailwindcss()],
  build: {
    
    rolldownOptions: {
      input: {
        home: entry('./index.html'),
        overview: entry('./pages/overview.html'),
        appointments: entry('./pages/appointments.html'),
        customers: entry('./pages/customers.html'),
        services: entry('./pages/services.html'),
        products: entry('./pages/products.html'),
        orders: entry('./pages/orders.html'),
        analytics: entry('./pages/analytics.html'),
        reports: entry('./pages/reports.html'),
        login: entry('./pages/login.html'),
        register: entry('./pages/register.html'),
        'forgot-password': entry('./pages/forgot-password.html'),
        settings: entry('./pages/settings.html'),
        profile: entry('./pages/profile.html'),
        'customer-home': entry('./pages/customer/index.html'),
        'customer-services': entry('./pages/customer/services.html'),
        'customer-booking': entry('./pages/customer/booking.html'),
        'customer-shop': entry('./pages/customer/shop.html'),
        'customer-cart': entry('./pages/customer/cart.html'),
        'customer-appointments': entry('./pages/customer/appointments.html'),
        'customer-orders': entry('./pages/customer/orders.html'),
        'customer-profile': entry('./pages/customer/profile.html'),
      },
    },
  },
})
