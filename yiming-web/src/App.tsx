import { BrowserRouter } from 'react-router-dom';
import { Layout } from './components/layout';
import './App.css';
import './styles/platformClosure.css';

function App() {
  return (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  );
}

export default App;
