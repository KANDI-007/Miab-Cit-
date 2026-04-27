import React from 'react';

export default function EventLog({ events, maxItems = 20 }) {
  const lines = (events || []).slice(-maxItems);
  return (
    <div className="ludo-panel-box">
      <div className="ludo-panel-title">📜 Journal</div>
      <div className="ludo-event-log-inner">
        {lines.length === 0 ? (
          <p>—</p>
        ) : (
          lines.map((e, i) => (
            <p key={`${i}-${e}`}>{e}</p>
          ))
        )}
      </div>
    </div>
  );
}
