import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import { ErrorBoundary } from './components/ErrorBoundary'
import { RequireAdmin } from './components/RequireAdmin'
import { RequireSession } from './components/RequireSession'
import { LoginPage } from './pages/LoginPage'
import { NewAppointmentPage } from './pages/NewAppointmentPage'
import { DisponibilidadPage } from './pages/DisponibilidadPage'
import { HorarioPage } from './pages/HorarioPage'
import { PreciosPage } from './pages/PreciosPage'
import { ResumenDetallePage } from './pages/ResumenDetallePage'
import { ResumenPage } from './pages/ResumenPage'
import { TodayPage } from './pages/TodayPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireSession />}>
        <Route path="/" element={<TodayPage />} />
        <Route path="/citas/nueva" element={<NewAppointmentPage />} />
        <Route element={<RequireAdmin />}>
          <Route path="/horario" element={<HorarioPage />} />
          <Route path="/disponibilidad" element={<DisponibilidadPage />} />
          <Route path="/precios" element={<PreciosPage />} />
          <Route path="/resumen" element={<ResumenPage />} />
          <Route path="/resumen/detalle" element={<ResumenDetallePage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ErrorBoundary>
          <AppRoutes />
        </ErrorBoundary>
      </AuthProvider>
    </BrowserRouter>
  )
}
