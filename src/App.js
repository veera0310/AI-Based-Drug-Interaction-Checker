// src/App.js

// The Home component is located inside the 'pages' directory.
// We need to update the import path to reflect this correct location.
import Home from './pages/Home';

/**
 * The main component for the application.
 * It serves as the entry point and renders the primary Home component.
 *
 * @returns {JSX.Element} The App component.
 */
function App() {
  return (
    // The Home component contains all the UI and logic for the drug interaction checker.
    // We are simply rendering it here as the main application view.
    <div className="App">
      <Home />
    </div>
  );
}

// Export the App component to be used by index.js
export default App;