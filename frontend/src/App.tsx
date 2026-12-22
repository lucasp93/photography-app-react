import './App.css'
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import MainHeader from './components/MainHeader';
import MainFooter from './components/MainFooter';
import InformationBanner from './components/InformationBanner';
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
          <InformationBanner />
          <MainHeader />
          <main className="flex w-full grow flex-col bg-gray-200 py-2">
            <div className="mx-auto flex w-full max-w-7xl grow flex-col px-0 py- sm:px-6 border rounded-lg bg-gradient-to-b from-white/90 via-neutral-100 to-gray-200/80 border border-neutral-300/70 shadow-sm rounded-2xl">
              <AppRoutes />
            </div>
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
