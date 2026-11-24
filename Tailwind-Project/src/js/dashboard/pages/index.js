import * as overview from './overview.js';
import * as appointments from './appointments.js';
import * as customers from './customers.js';
import * as services from './services.js';
import * as products from './products.js';
import * as orders from './orders.js';
import * as analytics from './analytics.js';
import * as reports from './reports.js';
import * as settings from './settings.js';
import * as profile from './profile.js';

// Each HTML page selects a module with defaults(), controls(), and render().
export const pages = { overview, appointments, customers, services, products, orders, analytics, reports, settings, profile };
