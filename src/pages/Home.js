import { useState } from 'react';
import {
  CheckCircle,
  XCircle,
  Loader
} from 'lucide-react';

const hardcodedData = {
  interactions: [
    { drug1: "Trioxsalen", drug2: "Verteporfin", description: "Trioxsalen may increase the photosensitizing activities of Verteporfin." },
    { drug1: "Aminolevulinic acid", drug2: "Verteporfin", description: "Aminolevulinic acid may increase the photosensitizing activities of Verteporfin." },
    { drug1: "Titanium dioxide", drug2: "Verteporfin", description: "Titanium dioxide may increase the photosensitizing activities of Verteporfin." },
    { drug1: "Tiaprofenic acid", drug2: "Verteporfin", description: "Tiaprofenic acid may increase the photosensitizing activities of Verteporfin." },
    { drug1: "Cyamemazine", drug2: "Verteporfin", description: "Cyamemazine may increase the photosensitizing activities of Verteporfin." },
    { drug1: "Temoporfin", drug2: "Verteporfin", description: "Temoporfin may increase the photosensitizing activities of Verteporfin." },
    { drug1: "Methoxsalen", drug2: "Verteporfin", description: "Methoxsalen may increase the photosensitizing activities of Verteporfin." },
    { drug1: "Hexaminolevulinate", drug2: "Verteporfin", description: "Hexaminolevulinate may increase the photosensitizing activities of Verteporfin." },
    { drug1: "Benzophenone", drug2: "Verteporfin", description: "Benzophenone may increase the photosensitizing activities of Verteporfin." },
    { drug1: "Riboflavin", drug2: "Verteporfin", description: "Riboflavin may increase the photosensitizing activities of Verteporfin." },
    { drug1: "Carprofen", drug2: "Verteporfin", description: "Carprofen may increase the photosensitizing activities of Verteporfin." },
    { drug1: "Cyclophosphamide", drug2: "Verteporfin", description: "Cyclophosphamide may increase the cardiotoxic activities of Verteporfin." },
    { drug1: "Paclitaxel", drug2: "Verteporfin", description: "The risk or severity of adverse effects can be increased when Paclitaxel is combined with Verteporfin." },
    { drug1: "Docetaxel", drug2: "Verteporfin", description: "The risk or severity of adverse effects can be increased when Docetaxel is combined with Verteporfin." },
    { drug1: "Cabazitaxel", drug2: "Verteporfin", description: "The risk or severity of adverse effects can be increased when Cabazitaxel is combined with Verteporfin." },
    { drug1: "Aminolevulinic acid", drug2: "Digoxin", description: "Aminolevulinic acid may decrease the cardiotoxic activities of Digoxin." },
    { drug1: "Temoporfin", drug2: "Digoxin", description: "Temoporfin may decrease the cardiotoxic activities of Digoxin." },
    { drug1: "Cyclophosphamide", drug2: "Digoxin", description: "Cyclophosphamide may decrease the cardiotoxic activities of Digoxin." },
    { drug1: "Paclitaxel", drug2: "Digoxin", description: "Paclitaxel may decrease the cardiotoxic activities of Digoxin." },
    { drug1: "Docetaxel", drug2: "Digoxin", description: "Docetaxel may decrease the cardiotoxic activities of Digoxin." },
  ],
  synonyms: {
    "lepirudin": "Lepirudin",
    "cetuximab": "Cetuximab",
    "dornase alfa": "Dornase alfa",
    "denileukin diftitox": "Denileukin diftitox",
    "etanercept": "Etanercept",
    "bivalirudin": "Bivalirudin",
    "leuprolide": "Leuprolide",
  },
};

const App = () => {
  const [drug1, setDrug1] = useState('');
  const [drug2, setDrug2] = useState('');
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isApiLoading, setIsApiLoading] = useState(false);

  const getGeminiLlmExplanation = async (prompt) => {
    const apiKey = "AIzaSyBbJl8Y0PGoPxd2dw-6RDfdhCnXEIPaX6Q";
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
    const payload = {
      contents: [{
        role: "user",
        parts: [{ text: prompt }]
      }]
    };

    let retries = 0;
    const maxRetries = 5;

    while (retries < maxRetries) {
      try {
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          const errorMessage = `HTTP error! status: ${response.status}`;
          console.error(errorMessage);
          throw new Error(errorMessage);
        }

        const result = await response.json();
        const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return text;
        } else {
          return "No explanation available from the AI.";
        }
      } catch (e) {
        console.error("API call failed:", e);
        const waitTime = Math.pow(2, retries) * 1000;
        console.warn(`Retrying in ${waitTime}ms...`);
        await new Promise(res => setTimeout(res, waitTime));
        retries++;
      }
    }
    return "Failed to get an explanation from the AI after multiple retries.";
  };

  const findCommonName = (drugName) => {
    // Add .trim() to handle leading/trailing whitespace
    const commonName = hardcodedData.synonyms[drugName.toLowerCase().trim()];
    return commonName || drugName;
  };

  const checkInteraction = async () => {
    setIsLoading(true);
    setResult(null);

    // Trim the inputs before using them in the search
    const drug1Trimmed = drug1.trim();
    const drug2Trimmed = drug2.trim();

    const drug1Common = findCommonName(drug1Trimmed);
    const drug2Common = findCommonName(drug2Trimmed);

    const foundInteraction = hardcodedData.interactions.find(
      (item) =>
        (item.drug1.toLowerCase() === drug1Common.toLowerCase() && item.drug2.toLowerCase() === drug2Common.toLowerCase()) ||
        (item.drug1.toLowerCase() === drug2Common.toLowerCase() && item.drug2.toLowerCase() === drug1Common.toLowerCase())
    );

    let dbDescription;
    if (foundInteraction) {
      dbDescription = foundInteraction.description;
    } else {
      dbDescription = "No specific interaction found in our dataset.";
    }

    setIsApiLoading(true);
    let llmExplanation;
    try {
      const llmPrompt = foundInteraction ? 
        `Explain the drug interaction between ${drug1Common} and ${drug2Common}. The description from a drug dataset is: '${foundInteraction.description}'. Provide a clear and concise explanation, suitable for both patients and healthcare professionals.` :
        `What is a potential drug interaction between ${drug1Common} and ${drug2Common}? Provide a concise summary based on medical knowledge, and mention if there are no known major interactions. It is important to note that this is not medical advice and a professional should be consulted.`;
      
      llmExplanation = await getGeminiLlmExplanation(llmPrompt);
    } catch (e) {
      console.error("Failed to get AI explanation:", e);
      llmExplanation = "Failed to get an explanation from the AI.";
    } finally {
      setIsApiLoading(false);
    }
    
    setResult({
      drug1: drug1Common,
      drug2: drug2Common,
      description: dbDescription,
      explanation: llmExplanation,
      found: !!foundInteraction
    });

    setIsLoading(false);
  };

  return (
    <>
      <style>
        {`
          :root {
            --bg-light: #f3f4f6;
            --bg-card-light: #fff;
            --text-light: #111827;
            --text-gray-light: #6b7280;
            --border-light: #e5e7eb;
            --bg-input-light: #f9fafb;
            --text-placeholder-light: #9ca3af;
            --color-blue: #2563eb;
            --color-blue-dark: #1d4ed8;
            --shadow-xl: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
            --shadow-inner: inset 0 2px 4px 0 rgba(0, 0, 0, 0.06);
          }

          .app-container {
            min-height: 100vh;
            background-color: var(--bg-light);
            color: var(--text-light);
            font-family: 'Inter', sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 1rem;
          }

          .card {
            background-color: var(--bg-card-light);
            border-radius: 1rem; /* 16px */
            box-shadow: var(--shadow-xl);
            width: 100%;
            max-width: 48rem; /* 768px */
            padding: 2rem;
            box-sizing: border-box;
            display: flex;
            flex-direction: column;
            gap: 2rem;
          }

          .header {
            text-align: center;
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
          }

          .title {
            font-size: 2.25rem; /* 36px */
            line-height: 2.5rem; /* 40px */
            font-weight: 800; /* extabold */
            color: var(--color-blue);
          }

          .subtitle {
            color: var(--text-gray-light);
            font-size: 1.125rem; /* 18px */
            line-height: 1.75rem; /* 28px */
            max-width: 28rem;
            margin-left: auto;
            margin-right: auto;
          }

          .input-section {
            display: flex;
            flex-direction: column;
            gap: 1rem;
          }

          .input-group {
            display: flex;
            flex-direction: column;
            gap: 1rem;
          }

          @media (min-width: 640px) {
            .input-group {
              flex-direction: row;
            }
          }

          .input-wrapper {
            flex: 1;
            position: relative;
          }

          .input-field {
            width: 100%;
            padding: 0.75rem 2.5rem 0.75rem 1rem;
            border: 1px solid var(--border-light);
            border-radius: 0.75rem; /* 12px */
            background-color: var(--bg-input-light);
            outline: none;
            transition: all 0.3s ease-in-out;
            box-sizing: border-box;
          }

          .input-field::placeholder {
            color: var(--text-placeholder-light);
          }

          .input-field:focus {
            border-color: var(--color-blue);
            box-shadow: 0 0 0 2px var(--color-blue);
          }

          .input-label {
            position: absolute;
            right: 0.75rem;
            top: 50%;
            transform: translateY(-50%);
            color: var(--text-placeholder-light);
            font-size: 0.875rem;
          }

          .check-button {
            width: 100%;
            padding: 0.75rem 1rem;
            border-radius: 0.75rem; /* 12px */
            font-weight: 700;
            color: #fff;
            background-color: var(--color-blue);
            transition: all 0.3s ease-in-out;
            border: none;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
          }

          .check-button:disabled {
            background-color: #9ca3af;
            cursor: not-allowed;
          }

          .check-button:hover:not(:disabled) {
            background-color: var(--color-blue-dark);
            transform: scale(1.02);
          }

          .results-section {
            background-color: var(--bg-input-light);
            border-radius: 1rem;
            padding: 1.5rem;
            border: 1px solid var(--border-light);
            box-shadow: var(--shadow-inner);
            display: flex;
            flex-direction: column;
            gap: 1.5rem;
          }

          .results-title {
            font-size: 1.5rem;
            font-weight: 700;
            text-align: center;
            color: #1f2937;
          }

          .result-item {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
          }

          .result-heading {
            font-size: 1.125rem;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 0.5rem;
          }
          
          .result-heading svg {
            color: var(--color-blue);
          }

          .result-text {
            color: var(--text-gray-light);
            line-height: 1.5;
            font-size: 1rem;
          }

          .loader-container {
            display: flex;
            align-items: center;
            color: var(--text-gray-light);
          }

          @keyframes spin {
            from {
              transform: rotate(0deg);
            }
            to {
              transform: rotate(360deg);
            }
          }

          .animate-spin {
            animation: spin 1s linear infinite;
          }
        `}
      </style>
      <div className="app-container">
        <div className="card">
          {/* Header */}
          <div className="header">
            <h1 className="title">
              AI Drug Interaction Checker
            </h1>
            <p className="subtitle">
              Leveraging AI for safe and comprehensive medication analysis.
            </p>
          </div>

          {/* Input section */}
          <div className="input-section">
            <div className="input-group">
              <div className="input-wrapper">
                <input
                  type="text"
                  value={drug1}
                  onChange={(e) => setDrug1(e.target.value)}
                  placeholder="e.g., Aspirin"
                  className="input-field"
                />
                <span className="input-label">
                  Drug 1
                </span>
              </div>
              
              <div className="input-wrapper">
                <input
                  type="text"
                  value={drug2}
                  onChange={(e) => setDrug2(e.target.value)}
                  placeholder="e.g., Warfarin"
                  className="input-field"
                />
                <span className="input-label">
                  Drug 2
                </span>
              </div>
            </div>
            
            <button
              onClick={checkInteraction}
              disabled={!drug1 || !drug2 || isLoading}
              className="check-button"
            >
              {isLoading ? (
                <span className="loader-container">
                  <Loader className="animate-spin" size={20} style={{ marginRight: '0.5rem' }} /> Checking...
                </span>
              ) : (
                'Check for Interactions'
              )}
            </button>
          </div>

          {/* Results section */}
          {result && (
            <div className="results-section">
              <h2 className="results-title">
                Results
              </h2>
              
              <div className="result-item">
                <h3 className="result-heading">
                  <span className="icon">
                    {result.found ? <CheckCircle size={20} /> : <XCircle size={20} />}
                  </span>
                  Dataset Description
                </h3>
                <p className="result-text">
                  {result.description}
                </p>
              </div>

              <div className="result-item">
                <h3 className="result-heading">
                  <span className="icon">
                    {result.explanation && !result.explanation.startsWith('Failed') ? <CheckCircle size={20} /> : <XCircle size={20} />}
                  </span>
                  AI Explanation
                </h3>
                {isApiLoading ? (
                  <div className="loader-container" style={{ animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}>
                    <Loader className="animate-spin" size={20} style={{ marginRight: '0.5rem' }} />
                    Generating AI explanation...
                  </div>
                ) : (
                  <p className="result-text">
                    {result.explanation}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default App;