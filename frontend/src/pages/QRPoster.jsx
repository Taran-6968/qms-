import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, Hospital, Activity, MapPin } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const QRPoster = () => {
  const { user } = useAuth();
  
  // The URL that the patient should scan
  // e.g. https://my-hospital-app.com/dashboard
  const scanUrl = window.location.origin + "/dashboard";

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      
      {/* Admin Controls - Hidden during printing */}
      <div className="nm-card p-6 flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-xl font-black text-[var(--nm-text)]">QR Code Poster</h2>
          <p className="text-sm font-bold text-[var(--nm-text-muted)] mt-1">Print this poster and place it at the reception or waiting area.</p>
        </div>
        <button 
          onClick={() => window.print()}
          className="nm-btn-primary px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-sm flex items-center gap-2"
        >
          <Printer className="h-4 w-4" /> Print Poster
        </button>
      </div>

      {/* Printable Poster Area */}
      <div className="bg-white text-black rounded-3xl shadow-2xl p-4 sm:p-6 flex flex-col items-center justify-center relative overflow-hidden print:shadow-none print:p-0 print:m-0 print:h-[100vh] print:justify-center print:box-border">
        
        {/* Background Accents (Visible on print) */}
        <div className="absolute top-0 left-0 w-full h-16 bg-[var(--nm-accent)] opacity-20 print:opacity-30"></div>
        <div className="absolute bottom-0 right-0 w-64 h-64 bg-[var(--nm-danger)] opacity-10 rounded-full blur-3xl print:opacity-20"></div>

        <div className="relative z-10 flex flex-col items-center text-center w-full max-w-2xl mx-auto space-y-4 print:space-y-6">
          
          {/* Header */}
          <div className="space-y-2 print:space-y-2">
            <div className="w-12 h-12 bg-[var(--nm-accent-dark)] rounded-2xl mx-auto flex items-center justify-center text-white shadow-lg rotate-3 mt-2">
              <Hospital className="h-6 w-6 -rotate-3" />
            </div>
            <h1 className="text-2xl sm:text-3xl print:text-4xl font-black tracking-tight text-gray-900 leading-tight">
              Smart Queue <br /> Management System
            </h1>
            <p className="text-sm sm:text-base print:text-lg font-semibold text-gray-600">Skip the line and get your token instantly.</p>
          </div>

          {/* QR Code Section */}
          <div className="bg-white p-4 print:p-4 rounded-[2rem] print:rounded-3xl shadow-[0_10px_30px_rgba(0,0,0,0.1)] print:shadow-none border-4 border-[var(--nm-accent)]">
            <QRCodeSVG 
              value={scanUrl} 
              size={200} 
              level="H"
              includeMargin={true}
              fgColor="#111827" 
            />
          </div>

          {/* Instructions */}
          <div className="space-y-3 print:space-y-4 bg-gray-50 w-full p-4 print:p-4 rounded-3xl border border-gray-200">
            <h2 className="text-lg print:text-xl font-black uppercase tracking-widest text-gray-800 flex items-center justify-center gap-2">
              <Activity className="h-4 w-4 text-[var(--nm-danger)]" /> How it works
            </h2>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-8 print:gap-4 text-left">
              <div className="flex items-center gap-4 print:gap-2">
                <div className="w-12 h-12 print:w-10 print:h-10 bg-gray-200 rounded-full flex items-center justify-center font-black text-xl print:text-lg text-gray-800 shrink-0">1</div>
                <p className="font-bold text-gray-700 print:text-sm">Open your<br/>phone camera</p>
              </div>
              <div className="flex items-center gap-4 print:gap-2">
                <div className="w-12 h-12 print:w-10 print:h-10 bg-gray-200 rounded-full flex items-center justify-center font-black text-xl print:text-lg text-gray-800 shrink-0">2</div>
                <p className="font-bold text-gray-700 print:text-sm">Scan the QR<br/>code above</p>
              </div>
              <div className="flex items-center gap-4 print:gap-2">
                <div className="w-12 h-12 print:w-10 print:h-10 bg-[var(--nm-accent)] text-white rounded-full flex items-center justify-center font-black text-xl print:text-lg shrink-0 shadow-lg">3</div>
                <p className="font-bold text-gray-800 print:text-sm">Get your Live<br/>Token instantly</p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="pt-6 print:pt-4 w-full border-t border-gray-200 flex justify-between items-center text-sm print:text-xs font-bold text-gray-500">
            <p className="flex items-center gap-2"><MapPin className="h-4 w-4 print:h-3 print:w-3" /> Scan to join live queue</p>
            <p>{scanUrl}</p>
          </div>
          
        </div>
      </div>

    </div>
  );
};

export default QRPoster;
