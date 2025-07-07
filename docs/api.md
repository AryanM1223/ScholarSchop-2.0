# ScholarShop 2.0 API Documentation

Welcome to the ScholarShop 2.0 API documentation. This guide provides a comprehensive overview of all available RESTful endpoints for the ScholarShop marketplace application. Use these APIs to manage products, users, authentication, and orders within the platform.

## Base URL

## API Endpoints

### Products
- `GET /api/products` - Retrieve a list of products.
- `GET /api/products/:id` - Retrieve details of a specific product.
- `POST /api/products` - Create a new product.
- `PUT /api/products/:id` - Update an existing product.
- `DELETE /api/products/:id` - Delete a product.

### Authentication
- `POST /api/auth/login` - User login.
- `POST /api/auth/register` - User registration.

### Users
- `GET /api/users/:id` - Retrieve user profile.
- `PUT /api/users/:id` - Update user profile.

### Orders
- `GET /api/orders` - Retrieve a list of orders.
- `GET /api/orders/:id` - Retrieve details of a specific order.
- `POST /api/orders` - Create a new order.
- `PUT /api/orders/:id` - Update an order.
- `DELETE /api/orders/:id` - Delete an order.

