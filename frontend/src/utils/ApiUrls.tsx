export const ApiUrls = {
    // Photos
    createPhoto: '/api/photos/',
    getPhotos: '/api/photos/',
    getPhoto: '/api/photos/:id',
    getFeaturedPhotos: '/api/photos/featured/',
    deletePhoto: '/api/photos',
    updatePhoto: '/api/photos/:id/',
    getFavoritePhotos: '/api/photos/favorites',
    // Album
    createAlbum: '/api/albums/',
    getAlbums: '/api/albums/',
    getAlbum: '/api/albums/:id',
    deleteAlbum: '/api/albums',
    updateAlbum: '/api/albums/:id/',
    // Order
    createOrder: '/api/orders/',
    getOrders: '/api/orders/',
    getUserOrders: '/api/orders/mine/',
    getOrderById: '/api/orders/:id',
    updateOrder: '/api/orders/:id/',
    deleteOrder: '/api/orders',
    // User
    createUser: '/api/users/',
    getUsers: '/api/users/',
    getUserByEmail: '/api/users?email=:email',
    getUser: '/api/users/:id',
    deleteUser: '/api/users',
    updateUser: '/api/users/:id/',
    confirmPasswordReset: '/api/password/reset/confirm/',
    // Chatbot
    chatBot: "/api/chat/",
    // Print prices
    getPrintPrices: "/api/print-prices/",
}