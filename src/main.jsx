import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './pages/Layout.jsx'
import ItemsList from './pages/ItemsList.jsx'
import Register from './pages/Register.jsx'
import Login from './pages/Login.jsx'
import MyBids from './pages/MyBids.jsx'
import Logout from './pages/Logout.jsx'
import ItemDetail from './pages/ItemDetail.jsx'
import CreateItem from './components/CreateItem.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="" element={<Layout />}>
          <Route index element={<ItemsList />} />
          <Route path="register" element={<Register />} />
          <Route path="login" element={<Login />} />
          <Route path="bids" element={<MyBids />} />
          <Route path="create-item" element={<CreateItem />} />
          <Route path="item/:id" element={<ItemDetail />} />
        </Route>
        <Route path="/logout" element={<Logout />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
