import React, { useState, useEffect, useRef } from 'react';
import { Copy, Check } from 'lucide-react';

export default function LightningInvoiceDisplay() {
  const [copied, setCopied] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(0);
  const canvasRef = useRef(null);
  
  const invoiceData = [
    {
      description: "VIP ACCESS",
      request: "lnbt53500-mocked-956798d14f551d6716f7fcdab06d701af7cb4035ae0a8a1ec3164202b4d3dd4202de38c8b610c14d3b9440f8d4f4bbabe89e548841a15e58120935864b26f71c011e04688a2dqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqb48dbfd8e479be974de6c31614d91a926696b415a29f180dc13c755796ab2e42a94e5bdf9349979b568829f3080bb133359d024c2b7ec7f63da974ed8a8b5654acc384591c15",
      satoshis: "53500"
    },
    {
      description: "VVIP ACCESS",
      request: "lnbt107000-mocked-4ff688904e2468bf4e590cbc518122abe38e98eceddf9b5efcff5428da9bd96a87544f4c9a94a54c1170faa64d0d045b59444b6809698730f842c50a9e2003f066454d3d3e92qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq6d74d808483ba4ebbe8d2fdc3e1fe8db367d884a86ffb649a73b83886d6fc6297e03e5848a8212757928e513810768edc12b1ad27c947154bcac4f719a976adb3aa2b76b364b",
      satoshis: "107000"
    }
  ];

  const currentInvoice = invoiceData[selectedInvoice];

  useEffect(() => {
    generateQRCode(currentInvoice.request);
  }, [currentInvoice.request]);

  const generateQRCode = (text) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
    script.onload = () => {
      canvas.innerHTML = '';
      new window.QRCode(canvas, {
        text: text,
        width: 256,
        height: 256,
        colorDark: '#000000',
        colorLight: '#ffffff',
        correctLevel: window.QRCode.CorrectLevel.M
      });
    };
    document.body.appendChild(script);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentInvoice.request);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const openInWallet = async () => {
    const invoice = currentInvoice.request;
    const lightningUri = `lightning:${invoice}`;

    // Try to open the wallet via URI scheme (mobile wallets typically handle this)
    try {
      // Create and click an anchor to trigger the OS 'Open with' dialog
      const a = document.createElement('a');
      a.href = lightningUri;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      a.remove();
      // Also copy to clipboard so user can paste into any wallet app if needed
      await navigator.clipboard.writeText(invoice);
      // small UX hint
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('openInWallet error', err);
      try {
        await navigator.clipboard.writeText(invoice);
        alert('Invoice copied to clipboard. Paste into your wallet to pay.');
      } catch (copyErr) {
        alert('Unable to open wallet or copy invoice automatically.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#02191D] flex items-center justify-center p-4">
      <div className="border border-[#0E464F] rounded-2xl shadow-2xl p-8 max-w-md w-full">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-300 mb-4">
            Lightning Invoice
          </h2>
          
          <div className="flex gap-2 justify-center mb-4">
            {invoiceData.map((invoice, index) => (
              <button
                key={index}
                onClick={() => setSelectedInvoice(index)}
                className={`px-6 py-2 rounded-lg font-semibold transition-colors ${
                  selectedInvoice === index
                    ? 'text-gray-200 bg-[#24A0B5] hover:bg-[#6ad0e2]'
                    : 'bg-gray-100 text-gray-400 hover:bg-[#eaf8fb] border border-[#24A0B5]'
                }`}
              >
                {invoice.description}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border-2 border-[#0E464F] mb-6">
          <div className="flex justify-center">
            <div ref={canvasRef} className="inline-block"></div>
          </div>
        </div>

        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-gray-300">Amount</span>
            <span className="text-2xl font-bold text-red-600">
              {parseInt(currentInvoice.satoshis).toLocaleString()} sats
            </span>
          </div>
        </div>

        <div className="mb-6">
          <label className="text-sm font-semibold text-gray-300 mb-2 block">
            Invoice String
          </label>
          <div className="relative">
            <div className="bg-gray-50 border border-[#24A0B5] rounded-lg p-3 pr-12 break-all text-xs font-mono text-gray-600 max-h-24 overflow-y-auto">
              {currentInvoice.request}
            </div>
            <button
              onClick={handleCopy}
              className="absolute right-2 top-2 p-2 bg-white rounded-md border border-gray-200 hover:bg-gray-50 transition-colors"
              title="Copy to clipboard"
            >
              {copied ? (
                <Check className="w-4 h-4 text-green-600" />
              ) : (
                <Copy className="w-4 h-4 text-gray-600" />
              )}
            </button>
          </div>
        </div>

        <div className="text-center">
          <p className="text-sm text-gray-300 mb-4">
            Scan the QR code with your Lightning wallet to pay
          </p>
          <button onClick={openInWallet} className="w-full text-gray-200 bg-[#24A0B5] hover:bg-[#6ad0e2] font-semibold py-3 px-6 rounded-lg transition-colors">
            Open in Wallet
          </button>
        </div>
      </div>
    </div>
  );
}