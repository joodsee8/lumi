import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import Admin from './Admin'
import Onboarding from './Onboarding'
import Pricing from './Pricing'
import Landing from './Landing'
import { Terms, Privacy } from './Legal'
import { IS_ADMIN, IS_ONBOARDING, IS_PRICING, IS_LANDING, LEGAL_PAGE } from './lib'
import './styles.css'
const Page = IS_ADMIN ? Admin
  : IS_ONBOARDING ? Onboarding
  : IS_PRICING ? Pricing
  : IS_LANDING ? Landing
  : LEGAL_PAGE === 'terminos' ? Terms
  : LEGAL_PAGE === 'privacidad' ? Privacy
  : App
createRoot(document.getElementById('root')).render(<Page />)
