# ScholarShop 2.0 - Marketplace Backend

A robust backend service for a peer-to-peer marketplace platform, enabling users to buy, sell, and trade items with integrated real-time chat.

**Live:** https://scholar-shop-front-haf7.vercel.app

## 📖 Overview

ScholarShop 2.0 is a modern Node.js backend application powering a feature-rich marketplace. It exposes RESTful APIs for user authentication, item management, real-time chat, reporting, and profile management.

## ✨ Features

- **User Authentication**: Secure JWT-based authentication with Google OAuth integration
- **Item Management**: Create, update, delete, and browse marketplace items
- **Real-time Chat**: WebSocket-powered messaging between buyers and sellers
- **Reporting System**: Users can report inappropriate items or behavior
- **Profile Management**: User profiles with verification
- **Service Listings**: Support for additional service offerings
- **Image Upload**: Multiple image uploads for items via Cloudinary
- **Category-based Search**: Filter and search items by categories

## 🚀 Getting Started

### Prerequisites

- Node.js (v14.x or higher)
- npm or yarn
- PostgreSQL database
- Cloudinary account (for image uploads)

### Installation

1. **Clone the repository:**
    ```bash
    git clone https://github.com/AryanM1223/ScholarShop-2.0.git
    cd ScholarShop-2.0
    ```

2. **Install dependencies:**
    ```bash
    npm install
    # or
    yarn install
    ```

3. **Set up environment variables:**
    ```bash
    cp config/config.env.example config/config.env
    # Edit config/config.env with your configuration
    ```

4. **Start the development server:**
    ```bash
    npm run dev
    # or
    yarn dev
    ```

## 🏗️ Project Structure

```
ScholarShop-2.0/
├── public/           # Static assets
├── src/              # Source code
│   ├── controllers/  # API controllers
│   ├── models/       # Database models
│   ├── routes/       # API routes
│   ├── utils/        # Utility functions
│   ├── middlewares/  # Express middlewares
│   └── config/       # Configuration files
├── docs/             # Documentation
├── tests/            # Test files
└── package.json      # Project dependencies
```

## 🔧 Technologies Used

- **Backend**: Node.js, Express.js
- **Database**: PostgreSQL
- **Authentication**: JWT, OAuth
- **Image Upload**: Cloudinary
- **Real-time Communication**: WebSocket
- **Deployment**: Heroku/AWS

## 📞 Contact

- GitHub: [@AryanM1223](https://github.com/AryanM1223)
- Project Link: [https://github.com/AryanM1223/ScholarShop-2.0](https://github.com/AryanM1223/ScholarShop-2.0)


