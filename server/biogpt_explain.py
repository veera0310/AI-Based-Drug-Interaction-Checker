import sys
import json
import pandas as pd
import os
import requests
import time

# Get the directory of the currently executing script
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
# Define paths to the CSV files. Use a relative path from the script's directory.
INTERACTIONS_CSV_PATH = os.path.join(SCRIPT_DIR, 'db_drug_interactions.csv')
VOCABULARY_CSV_PATH = os.path.join(SCRIPT_DIR, 'drugbank_all_drugbank_vocabulary.csv', 'drugbank vocabulary.csv')

def get_gemini_llm_explanation(prompt):
    """
    Calls the Gemini API with a given prompt to get an explanation.
    Includes exponential backoff for retries.
    """
    # API key is now loaded from the environment variable set by Node.js
    api_key = os.environ.get("GEMINI_API_KEY", "")
    
    if not api_key:
        return "API key not found. Please set the GEMINI_API_KEY environment variable."

    api_url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key={api_key}"
    headers = {
        'Content-Type': 'application/json'
    }
    payload = {
        'contents': [
            {
                'role': 'user',
                'parts': [
                    {'text': prompt}
                ]
            }
        ]
    }

    retries = 0
    max_retries = 5
    while retries < max_retries:
        try:
            response = requests.post(api_url, headers=headers, data=json.dumps(payload))
            response.raise_for_status() # Raises an HTTPError for bad responses (4xx or 5xx)
            result = response.json()
            
            # Check for content in the response
            if result.get('candidates') and result['candidates'][0].get('content'):
                text = result['candidates'][0]['content']['parts'][0]['text']
                return text
            else:
                return "No explanation available from the AI."

        except requests.exceptions.HTTPError as e:
            if e.response.status_code == 429: # Too many requests
                wait_time = 2 ** retries # Exponential backoff
                print(f"Rate limit exceeded. Retrying in {wait_time} seconds...", file=sys.stderr)
                time.sleep(wait_time)
                retries += 1
            else:
                print(f"HTTPError: {e}", file=sys.stderr)
                return f"An HTTP error occurred: {e.response.status_code} - {e.response.reason}"
        except requests.exceptions.RequestException as e:
            print(f"An error occurred during the API call: {e}", file=sys.stderr)
            return "Failed to get an explanation from the AI due to a network error."

    return "Failed to get an explanation from the AI after multiple retries due to rate limiting."

def find_synonym(drug_name, vocabulary_df):
    """Finds the common name of a drug using its synonyms."""
    drug_name_lower = drug_name.lower().strip()
    
    # Check common name directly
    if drug_name_lower in vocabulary_df['Common name'].str.lower().values:
        return drug_name
    
    # Check synonyms
    # The 'Synonyms' column contains pipe-separated values.
    synonym_match = vocabulary_df[
        vocabulary_df['Synonyms'].str.lower().str.contains(f'\\b{drug_name_lower}\\b', na=False)
    ]
    if not synonym_match.empty:
        # Return the common name from the first match
        return synonym_match.iloc[0]['Common name']
        
    return None

def find_interaction(drug1, drug2, interactions_df):
    """
    Finds a drug interaction between two drugs.
    It checks both (drug1, drug2) and (drug2, drug1) pairs.
    """
    drug1_lower = drug1.lower().strip()
    drug2_lower = drug2.lower().strip()
    
    interaction_1_2 = interactions_df[
        (interactions_df['Drug 1'].str.lower() == drug1_lower) &
        (interactions_df['Drug 2'].str.lower() == drug2_lower)
    ]
    if not interaction_1_2.empty:
        return interaction_1_2.iloc[0]

    interaction_2_1 = interactions_df[
        (interactions_df['Drug 1'].str.lower() == drug2_lower) &
        (interactions_df['Drug 2'].str.lower() == drug1_lower)
    ]
    if not interaction_2_1.empty:
        return interaction_2_1.iloc[0]

    return None

# --- Main logic ---

if __name__ == "__main__":
    if len(sys.argv) < 3:
        # Print a JSON error to stdout for the Node.js server to parse
        print(json.dumps({'error': 'Two drug names are required.', 'details': 'Usage: python biogpt_explain.py <drug1> <drug2>'}))
        sys.exit(1)

    drug1_input = sys.argv[1]
    drug2_input = sys.argv[2]
    
    try:
        # Load dataframes
        interactions_df = pd.read_csv(INTERACTIONS_CSV_PATH)
        vocabulary_df = pd.read_csv(VOCABULARY_CSV_PATH, encoding='utf-8')

        # Find common names using the vocabulary data
        drug1_common = find_synonym(drug1_input, vocabulary_df)
        drug2_common = find_synonym(drug2_input, vocabulary_df)
        
        # If no synonyms are found, use the original input name
        drug1_lookup = drug1_common if drug1_common else drug1_input
        drug2_lookup = drug2_common if drug2_common else drug2_input
        
        # Look for interaction in the interactions data
        interaction_found = find_interaction(drug1_lookup, drug2_lookup, interactions_df)

        if interaction_found is not None:
            interaction_description = interaction_found['Interaction Description']
            
            # Construct the prompt for the LLM
            llm_prompt = (
                f"Explain the drug interaction between {drug1_lookup} and {drug2_lookup}. "
                f"The description from a drug database is: '{interaction_description}'. "
                "Provide a clear and concise explanation, suitable for both patients and healthcare professionals."
            )
            
            # Get the explanation from the LLM
            llm_explanation = get_gemini_llm_explanation(llm_prompt)
            
            # Create a success response
            response = {
                'drugs': [drug1_input, drug2_input],
                'interaction_found': True,
                'interaction_description': interaction_description,
                'llm_explanation': llm_explanation
            }
        else:
            # If no interaction is found, ask the LLM for a general explanation
            llm_prompt = (
                f"What is a potential drug interaction between {drug1_input} and {drug2_input}? "
                "Provide a concise summary based on medical knowledge, and mention if there are no known major interactions. "
                "It is important to note that this is not medical advice and a professional should be consulted."
            )
            llm_explanation = get_gemini_llm_explanation(llm_prompt)
            
            # Create a no-interaction response
            response = {
                'drugs': [drug1_input, drug2_input],
                'interaction_found': False,
                'interaction_description': "No known interaction found in our database.",
                'llm_explanation': llm_explanation
            }

        # Print the final JSON response to stdout
        print(json.dumps(response))
        
    except FileNotFoundError as e:
        error_msg = f"A required data file was not found: {e.filename}. Please make sure 'db_drug_interactions.csv' and 'drugbank vocabulary.csv' are in the correct location."
        # Print a clear error message to stderr
        print(error_msg, file=sys.stderr)
        # Print a JSON error to stdout for the Node.js server to parse
        print(json.dumps({'error': 'File not found', 'details': error_msg}))
        sys.exit(1)
    except Exception as e:
        error_msg = f"An unexpected error occurred during script execution: {str(e)}"
        # Print a clear error message to stderr
        print(error_msg, file=sys.stderr)
        # Print a JSON error to stdout for the Node.js server to parse
        print(json.dumps({'error': 'Server-side error', 'details': error_msg}))
        sys.exit(1)