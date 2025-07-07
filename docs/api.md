# ScholarShop 2.0 API Documentation

Welcome to the ScholarShop 2.0 API documentation. This guide provides a comprehensive overview of all available RESTful endpoints for the ScholarShop marketplace application. Use these APIs to manage products, users, authentication, and orders within the platform.

## Base URL

## API Endpoints

### Products
- `GET /products` - Retrieve a list of products.
- `GET /products/:id` - Retrieve details of a specific product.
- `POST /products` - Create a new product.
- `PUT /products/:id` - Update an existing product.
- `DELETE /products/:id` - Delete a product.

### Authentication
- `POST /auth/login` - User login.
- `POST /auth/register` - User registration.

### Users
- `GET /users/:id` - Retrieve user profile.
- `PUT /users/:id` - Update user profile.

### Orders
- `GET /orders` - Retrieve a list of orders.
- `GET /orders/:id` - Retrieve details of a specific order.
- `POST /orders` - Create a new order.
- `PUT /orders/:id` - Update an order.
- `DELETE /orders/:id` - Delete an order.

