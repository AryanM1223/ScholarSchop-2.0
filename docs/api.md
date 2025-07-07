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

### Items
- `POST /item/add-item` - Add a new item (requires authentication, supports up to 4 images).
- `GET /item/get-item-details/:itemId` - Retrieve details of a specific item.
- `GET /item/get-all-items` - Retrieve a list of all items.
- `PUT /item/update-item-status/:itemId` - Update the status of an item.
- `DELETE /item/delete-item/:itemId` - Delete an item (requires authentication).
- `GET /item/:itemId` - Retrieve item by ID (requires authentication).
- `GET /item/:itemId/buyers` - Retrieve buyers for a specific item (requires authentication).
- `PUT /item/update-item/:itemId` - Update an existing item (requires authentication, supports up to 4 images).
- `GET /item/get-item-by-category/:category` - Retrieve items by category.

### Chat
- `POST /chat/store-message` - Store a new chat message (requires authentication).
- `GET /chat/recent/:itemId` - Get recent chats for a specific item (requires authentication).

### Profile
- `GET /profile/get-profile` - Retrieve the authenticated user's profile.
- `PUT /profile/update-profile-picture/:userId` - Update the user's profile picture (requires authentication, multipart/form-data).

### Report
- `POST /report/report-item/:itemId` - Report an item (requires authentication).

