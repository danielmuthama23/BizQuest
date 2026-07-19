import React from "react";

const OPTIONS_BY_MILESTONE = {
  idea_defined: ["Commit to this idea", "Explore an alternative first", "Narrow the idea further"],
  customer_validated: ["Trust the signal, move forward", "Run more interviews first", "Rework the value prop"],
  product_launch: ["Launch immediately", "Delay release", "Hire more developers", "Pivot strategy"],
  new_hire: ["Hire now", "Hire a contractor instead", "Wait one more month"],
  funding_round: ["Accept the term sheet", "Negotiate valuation", "Walk away", "Seek another investor"],
  scale_ops: ["Scale aggressively", "Scale cautiously", "Hold current scale"],
  crisis_resolved: ["Cut costs and stabilize", "Pivot the business", "Raise a bridge round"],
  global_expansion: ["Expand now", "Pilot one new market first", "Delay expansion"],
};

export default function DecisionModal({ milestone, onChoose }) {
  if (!milestone) return null;
  const options = OPTIONS_BY_MILESTONE[milestone] || ["Approve", "Reject"];

  return (
    <div className="decision-modal-backdrop">
      <div className="decision-modal">
        <h3>Executive decision required</h3>
        <p style={{ color: "var(--text-dim)", fontSize: "0.85rem" }}>
          Your board has reasoned through this, but the milestone
          "<strong>{milestone.replace(/_/g, " ")}</strong>" needs your call before
          anything irreversible happens.
        </p>
        <div className="decision-options">
          {options.map((opt) => (
            <button key={opt} onClick={() => onChoose(opt)}>
              {opt}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
