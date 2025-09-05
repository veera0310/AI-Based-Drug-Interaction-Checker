import React from "react";

const DrugResult = ({ drugList }) => {
  return (
    <div className="drug-result">
      <h3>Drugs Added:</h3>
      <ul>
        {drugList.map((drug, index) => (
          <li key={index}>{drug}</li>
        ))}
      </ul>
    </div>
  );
};

export default DrugResult;