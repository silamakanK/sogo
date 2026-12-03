import { Navigate, Route, Routes } from 'react-router-dom'
import { AccountPage } from '../features/account/AccountPage'
import { GoogleSignupPage } from '../features/auth/GoogleSignupPage'
import { LoginPage } from '../features/auth/LoginPage'
import { SignupPage } from '../features/auth/SignupPage'
import { CartPage } from '../features/cart/CartPage'
import { CatalogPage } from '../features/catalog/CatalogPage'
import { ClientChatPage } from '../features/chat/ClientChatPage'
import { OrdersPage } from '../features/orders/OrdersPage'
import { ClientLayout } from '../layouts/ClientLayout'
import { ArrivalPage } from '../features/butcher/ArrivalPage'
import { CustomersPage } from '../features/butcher/CustomersPage'
import { ButcherAccountPage } from '../features/butcher/AccountPage'
import { ButcherChatPage, ButcherMessagesPage } from '../features/butcher/MessagesPage'
import { MoneyPage } from '../features/butcher/MoneyPage'
import { ProductsPage } from '../features/butcher/ProductsPage'
import { RoutePage } from '../features/butcher/RoutePage'
import { ButcherOrdersPage } from '../features/butcher/OrdersPage'
import { StockPage } from '../features/butcher/StockPage'
import { TodayPage } from '../features/butcher/TodayPage'
import { StatsPage } from '../features/butcher/StatsPage'
import { ButcherLayout } from '../layouts/ButcherLayout'
import { LegalNoticePage, PrivacyPage, TermsPage } from '../features/legal/LegalPages'
import { GuestOnly, RequireRole } from './guards'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/connexion" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path="/inscription" element={<GuestOnly><SignupPage /></GuestOnly>} />
      <Route path="/mentions-legales" element={<LegalNoticePage />} />
      <Route path="/confidentialite" element={<PrivacyPage />} />
      <Route path="/conditions-de-vente" element={<TermsPage />} />
      <Route path="/inscription/google" element={<GuestOnly><GoogleSignupPage /></GuestOnly>} />
      <Route element={<RequireRole role="client"><ClientLayout /></RequireRole>}>
        <Route index element={<CatalogPage />} />
        <Route path="panier" element={<CartPage />} />
        <Route path="commandes" element={<OrdersPage />} />
        <Route path="messages" element={<ClientChatPage />} />
        <Route path="compte" element={<AccountPage />} />
      </Route>
      <Route path="/boucher" element={<RequireRole role="butcher"><ButcherLayout /></RequireRole>}>
        <Route index element={<TodayPage />} />
        <Route path="commandes" element={<ButcherOrdersPage />} />
        <Route path="stock" element={<StockPage />} />
        <Route path="stock/arrivage" element={<ArrivalPage />} />
        <Route path="tournee" element={<RoutePage />} />
        <Route path="argent" element={<MoneyPage />} />
        <Route path="argent/stats" element={<StatsPage />} />
        <Route path="produits" element={<ProductsPage />} />
        <Route path="clients" element={<CustomersPage />} />
        <Route path="messages" element={<ButcherMessagesPage />} />
        <Route path="compte" element={<ButcherAccountPage />} />
      </Route>
      <Route path="/boucher/messages/:id" element={<RequireRole role="butcher"><ButcherChatPage /></RequireRole>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
