import './App.css'
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import MainHeader from './components/MainHeader';
import MainFooter from './components/MainFooter';
import AppRoutes from './routes/AppRoutes';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ChatbotWidget } from './components/ChatbotWidget';

export const App: React.FC = () => {
  const enableChatbot = import.meta.env.VITE_ENABLE_CHATBOT === "true";
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <MainHeader />
          <main className="flex-1 flex flex-col bg-gray-100">
            <AppRoutes />
          </main>
          <MainFooter name="Photography App" />
          {enableChatbot ?
            <ChatbotWidget />
            : null}
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App;
