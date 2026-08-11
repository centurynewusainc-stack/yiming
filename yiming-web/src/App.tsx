import { BrowserRouter } from 'react-router-dom'

import RuntimeLayout from '@runtime-layout'
import './App.css'
import './styles/platformClosure.css'

export function YimingApp() {
  return (
    <BrowserRouter>
      <RuntimeLayout />
    </BrowserRouter>
  )
}

export default YimingApp
