import React from 'react';

export const AndroidGestureBar: React.FC<{ dark?: boolean }> = ({ dark = true }) => {
  return (
    <div
      id="android-gesture-bar"
      className={`w-full h-4 flex items-center justify-center select-none ${
        dark ? 'bg-[#0b1120]' : 'bg-slate-100'
      }`}
    >
      <div
        className={`w-28 h-1 rounded-full ${
          dark ? 'bg-slate-500/60' : 'bg-slate-400'
        }`}
      />
    </div>
  );
};
