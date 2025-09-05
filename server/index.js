import express from 'express';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

// Get the directory name in ES Module syntax
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 3001; // Choose a different port from your React app

// Use CORS to allow requests from the React frontend
app.use(cors());
app.use(express.json());

// API endpoint to check drug interactions
app.post('/api/check-interaction', (req, res) => {
    const { drug1, drug2 } = req.body;

    if (!drug1 || !drug2) {
        return res.status(400).json({ error: 'Please provide both drug1 and drug2.' });
    }

    // Path to the Python script
    const scriptPath = path.join(__dirname, 'biogpt_explain.py');
    
    // Log the path for debugging
    console.log(`Attempting to run Python script at: ${scriptPath}`);

    // Spawn a new Python process using 'python' which is more common on Windows
    const pythonProcess = spawn('python', [scriptPath, drug1, drug2]);
    let scriptOutput = '';
    let scriptError = '';

    // Collect data from script's stdout
    pythonProcess.stdout.on('data', (data) => {
        scriptOutput += data.toString();
    });

    // Collect data from script's stderr
    pythonProcess.stderr.on('data', (data) => {
        scriptError += data.toString();
    });

    // Handle process close event
    pythonProcess.on('close', (code) => {
        if (code !== 0) {
            console.error(`Python script exited with code ${code}.`);
            console.error(`Stderr: ${scriptError}`);
            return res.status(500).json({ 
                error: 'Failed to run interaction checker. Check server console for details.', 
                details: scriptError 
            });
        }

        try {
            const result = JSON.parse(scriptOutput);
            res.json(result);
        } catch (e) {
            console.error('Failed to parse Python script output:', e);
            console.error('Raw output:', scriptOutput);
            res.status(500).json({ error: 'Invalid response from interaction checker.', details: `Raw output: ${scriptOutput}` });
        }
    });

    pythonProcess.on('error', (err) => {
        console.error('Failed to start Python process.', err);
        res.status(500).json({ error: 'Failed to start Python process. Is Python installed and in your PATH?', details: err.message });
    });
});

app.listen(port, () => {
    console.log(`Server listening at http://localhost:${port}`);
});