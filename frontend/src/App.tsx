import { Route, Routes } from 'react-router'
import { BusinessRoute, PersonRoute } from './components/AccountRoutes'
import { AppShell } from './components/AppShell'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Blocked } from './screens/Blocked'
import { BusinessDeal } from './screens/business/BusinessDeal'
import { BusinessHome } from './screens/business/BusinessHome'
import { BusinessPartner } from './screens/business/BusinessPartner'
import { BusinessSettings } from './screens/business/BusinessSettings'
import { Chat } from './screens/Chat'
import { Deals } from './screens/Deals'
import { Feedback } from './screens/Feedback'
import { HangoutDetail } from './screens/HangoutDetail'
import { Help } from './screens/Help'
import { Home } from './screens/Home'
import { Interests } from './screens/Interests'
import { Landing } from './screens/Landing'
import { Login } from './screens/Login'
import { NotFound } from './screens/NotFound'
import { Notifications } from './screens/Notifications'
import { Post } from './screens/Post'
import { Premium } from './screens/Premium'
import { Privacy } from './screens/Privacy'
import { Profile } from './screens/Profile'
import { Report } from './screens/Report'
import { Settings } from './screens/Settings'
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
          <Route element={<PersonRoute />}>
            <Route path="home" element={<Home />} />
            <Route path="hangouts/:id" element={<HangoutDetail />} />
            <Route path="hangouts/:id/chat" element={<Chat />} />
            <Route path="hangouts/:id/feedback" element={<Feedback />} />
            <Route path="post" element={<Post />} />
            <Route path="deals" element={<Deals />} />
            <Route path="premium" element={<Premium />} />
            <Route path="profile" element={<Profile />} />
            <Route path="settings" element={<Settings />} />
            <Route path="interests" element={<Interests />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="report" element={<Report />} />
            <Route path="blocked" element={<Blocked />} />
            <Route path="help" element={<Help />} />
            <Route path="privacy" element={<Privacy />} />
          </Route>
          <Route element={<BusinessRoute />}>
            <Route path="business" element={<BusinessHome />} />
            <Route path="business/partner" element={<BusinessPartner />} />
            <Route path="business/deal" element={<BusinessDeal />} />
            <Route path="business/settings" element={<BusinessSettings />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
