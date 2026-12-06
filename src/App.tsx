import React from 'react';
import PardonCalculatorView from './components/PardonCalculatorView';

export default function App() {
  return (
    <div className="min-h-screen bg-[#0B0C0E] text-[#F4F4F5] overflow-x-hidden">
      <main className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 py-4 sm:py-6">
        <PardonCalculatorView />
      </main>
    </div>
  );
}
