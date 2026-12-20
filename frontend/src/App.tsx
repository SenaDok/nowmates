import { Route, Routes } from 'react-router'
import { AppShell } from './components/AppShell'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Home } from './screens/Home'
import { Landing } from './screens/Landing'
import { Login } from './screens/Login'
import { NotFound } from './screens/NotFound'
import { Signup } from './screens/signup/Signup'

export function App() {
  return (
    <Routes>
      {/* Landing is full-screen, without the top bar */}
      <Route index element={<Landing />} />
      <Route element={<AppShell />}>
        <Route path="login" element={<Login />} />
        <Route path="signup" element={<Signup />} />
        <Route element={<ProtectedRoute />}>
          <Route path="home" element={<Home />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
