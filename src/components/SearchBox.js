import React, { useState } from 'react';

const SearchBox = ({ addDrug }) => {
    const [inputDrug, setInputDrug] = useState('');

    const handleAddDrug = () => {
        if (inputDrug.trim() !== '') {
            addDrug(inputDrug.trim());
            setInputDrug(''); // Clear the input field after adding
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            handleAddDrug();
        }
    };

    return (
        <div className="search-box-container">
            <input
                type="text"
                value={inputDrug}
                onChange={(e) => setInputDrug(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Enter drug name"
            />
            <button onClick={handleAddDrug}>Add Drug</button>
        </div>
    );
};

export default SearchBox;