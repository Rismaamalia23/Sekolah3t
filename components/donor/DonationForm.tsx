'use client';

import React, { useState, useEffect } from 'react';
import { submitMidtransDonation, verifyMidtransPayment } from '@/lib/donor-api';
import toast from 'react-hot-toast';

interface DonationFormProps {
  campaignId: string;
  campaignTitle: string;
  onSubmit?: (amount: number) => void;
  isLoading?: boolean;
}

declare global {
  interface Window {
    snap: any;
  }
}

export const DonationForm: React.FC<DonationFormProps> = ({
  campaignId,
  campaignTitle,
  onSubmit,
  isLoading: propLoading = false,
}) => {
  const [amount, setAmount] = useState<string>('');
  const [donorName, setDonorName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string>('');
  const [isInternalLoading, setIsInternalLoading] = useState(false);

  const isLoading = propLoading || isInternalLoading;

  const predefinedAmounts = [50000, 100000, 250000, 500000, 1000000];

  useEffect(() => {
    const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || "SB-Mid-client-YOUR_CLIENT_KEY_HERE";
    // Prioritize explicit IS_PRODUCTION env var, fallback to prefix detection
    const isProduction = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === 'true';

    const snapScript = isProduction
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js";

    const script = document.createElement('script');
    script.src = snapScript;
    script.setAttribute('data-client-key', clientKey);
    script.async = true;

    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    }
  }, []);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    setAmount(value);
    setError('');
  };

  const handlePredefinedAmount = (value: number) => {
    setAmount(value.toString());
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!donorName.trim()) {
      setError('Nama donatur harus diisi');
      return;
    }

    const parsedAmount = parseInt(amount);

    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Jumlah donasi harus lebih dari 0');
      return;
    }

    if (parsedAmount < 10000) {
      setError('Jumlah donasi minimal Rp 10.000');
      return;
    }

    setIsInternalLoading(true);

    try {
      const data = await submitMidtransDonation(
        campaignId,
        donorName,
        parsedAmount,
        email,
        phone,
        isAnonymous
      );

      if (data.token) {
        if (window.snap) {
          window.snap.pay(data.token, {
            onSuccess: async function (result: any) {
              console.log("Payment Success Callback:", result);
              const orderId = data.orderId || result.order_id;

              // Give the backend a moment to process (or use our verify endpoint to force it)
              toast.loading("Memverifikasi pembayaran...", { id: 'verify-status' });

              try {
                // Force status verification/update in backend
                await verifyMidtransPayment(orderId);
                toast.success("Pembayaran Berhasil Diverifikasi!", { id: 'verify-status' });
              } catch (vErr) {
                console.warn("Verification delay/fail:", vErr);
                toast.success("Pembayaran Berhasil! (Update tertunda)", { id: 'verify-status' });
              }

              setSubmitted(true);
              if (onSubmit) onSubmit(parsedAmount);
            },
            onPending: function (result: any) {
              setSubmitted(true); // Treat as submitted (pending payment)
              if (onSubmit) onSubmit(parsedAmount);
              console.log("Payment Pending:", result);
              toast("Menunggu pembayaran...", { icon: '⏳' });
            },
            onError: function (result: any) {
              setError('Pembayaran gagal atau dibatalkan');
              console.error("Payment Error:", result);
              toast.error("Pembayaran gagal");
            },
            onClose: function () {
              console.log('Customer closed the popup without finishing the payment');
              toast("Pembayaran dibatalkan", { icon: '⚠️' });
            }
          });
        } else {
          setError('Gagal memuat sistem pembayaran (Snap.js). Silakan refresh halaman.');
          toast.error("Gagal memuat Midtrans Snap");
        }
      } else {
        // Handle server-side error message if no token
        setError(data.message || 'Gagal mendapatkan token pembayaran.');
        if (data.details) console.error("Payment Details:", data.details);
      }

    } catch (err: any) {
      console.error("Submission Error:", err);

      const errorMessage = err.response?.data?.message || err.message || 'Gagal mengirim donasi.';
      const errorDetails = err.response?.data?.details;

      if (err.response?.status === 401) {
        setError(`⚠️ ${errorMessage}\n\nPetunjuk: ${errorDetails || 'Cek Server Keys'}`);
        toast.error("Konfigurasi Midtrans Bermasalah");
      } else {
        setError(errorMessage);
        toast.error("Gagal memproses donasi");
      }
    } finally {
      setIsInternalLoading(false);
    }
  };


  if (submitted) {
    return (
      <div className="bg-gradient-to-br from-green-50 to-[#E6FFFA] border-2 border-green-200 rounded-lg p-6 text-center">
        <div className="flex justify-center mb-4">
          <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center animate-bounce">
            <svg
              className="w-8 h-8 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
        </div>
        <h3 className="text-xl font-bold text-green-700 mb-2">
          Terima Kasih! 🎉
        </h3>
        <p className="text-green-600 mb-3">
          Donasi Anda sedang diproses. Silakan selesaikan pembayaran Anda jika belum selesai.
        </p>
        <button
          onClick={() => setSubmitted(false)}
          className="text-sm font-bold text-green-700 underline"
        >
          Donasi Lagi
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-lg border-2 border-[#B2F5EA] p-6 shadow-lg">
      <h3 className="text-xl font-bold text-[#0F2F2E] mb-6">Donasi Sekarang</h3>

      {/* Donor Name */}
      <div className="mb-5">
        <label className="block text-sm font-semibold text-[#0F2F2E] mb-2">
          Nama Donatur *
        </label>
        <input
          type="text"
          value={donorName}
          onChange={(e) => setDonorName(e.target.value)}
          placeholder="Masukkan nama Anda"
          className="w-full px-4 py-3 border-2 border-[#B2F5EA] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#40E0D0] focus:border-transparent transition-all"
          disabled={isLoading}
          required
        />
      </div>

      {/* Email (Optional but recommended for Snap) */}
      <div className="mb-5">
        <label className="block text-sm font-semibold text-[#0F2F2E] mb-2">
          Email (Opsional - untuk bukti)
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="email@example.com"
          className="w-full px-4 py-3 border-2 border-[#B2F5EA] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#40E0D0] focus:border-transparent transition-all"
          disabled={isLoading}
        />
      </div>

      {/* Anonymous Toggle */}
      <div className="mb-5 flex items-center gap-2">
        <input
          type="checkbox"
          id="isAnonymous"
          checked={isAnonymous}
          onChange={(e) => setIsAnonymous(e.target.checked)}
          className="w-4 h-4 text-[#40E0D0] border-gray-300 rounded focus:ring-[#40E0D0]"
          disabled={isLoading}
        />
        <label htmlFor="isAnonymous" className="text-sm text-[#0F2F2E] cursor-pointer">
          Sembunyikan nama saya (Donasi sebagai Anonim)
        </label>
      </div>

      {/* Predefined Amounts */}
      <div className="mb-5">
        <label className="block text-sm font-semibold text-[#0F2F2E] mb-2">
          Pilih Jumlah Donasi *
        </label>
        <div className="grid grid-cols-2 gap-2">
          {predefinedAmounts.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => handlePredefinedAmount(preset)}
              className={`p-3 rounded-lg font-semibold text-sm transition-all ${amount === preset.toString()
                ? 'bg-gradient-to-r from-[#40E0D0] to-[#2CB1A6] text-white shadow-lg scale-105'
                : 'bg-[#E6FFFA] text-[#2CB1A6] hover:bg-[#CCFBF1] hover:scale-105'
                }`}
              disabled={isLoading}
            >
              {formatCurrency(preset)}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Amount */}
      <div className="mb-5">
        <label className="block text-sm font-semibold text-[#0F2F2E] mb-2">
          Atau Masukkan Jumlah Lain
        </label>
        <div className="relative">
          <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#4A6F6C] font-semibold">
            Rp
          </span>
          <input
            type="text"
            value={amount}
            onChange={handleAmountChange}
            placeholder="0"
            className="w-full pl-12 pr-4 py-3 border-2 border-[#B2F5EA] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#40E0D0] focus:border-transparent transition-all text-lg font-semibold"
            disabled={isLoading}
          />
        </div>
        {amount && (
          <p className="mt-2 text-sm text-[#4A6F6C]">
            Total: <span className="font-bold text-[#40E0D0] text-lg">{formatCurrency(parseInt(amount) || 0)}</span>
          </p>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border-2 border-red-200 rounded-lg flex gap-2">
          <span className="text-red-600 text-sm flex items-center">
            <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" />
            </svg>
            {error}
          </span>
        </div>
      )}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full py-4 bg-gradient-to-r from-[#40E0D0] to-[#2CB1A6] text-white font-bold rounded-lg hover:shadow-xl hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed text-lg"
      >
        {isLoading ? 'Memproses...' : '💳 Donasi Sekarang'}
      </button>

      <div className="mt-4 text-center">
        <img src="https://docs.midtrans.com/asset/image/payment-list.png" alt="Payment Methods" className="h-6 mx-auto opacity-70" />
      </div>
    </form>
  );
};
