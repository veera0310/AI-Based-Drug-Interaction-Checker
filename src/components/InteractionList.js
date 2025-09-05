import React from "react";

const InteractionList = ({ interactions }) => {
  return (
    <div className="interaction-list">
      <h3>Interactions:</h3>
      <div>{interactions ? interactions : "No interactions yet."}</div>
    </div>
  );
};

export default InteractionList;