import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import App from './App.jsx'
import Process from './pages/Process.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Review from './pages/Review.jsx'
import Reference from './pages/Reference.jsx'
import Demo from './pages/Demo.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<App />}>
          <Route index element={<Process />} />
          <Route path="run/:runId" element={<Process />} />
          <Route path="demo" element={<Demo />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="review" element={<Review />} />
          <Route path="reference" element={<Reference />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
)
