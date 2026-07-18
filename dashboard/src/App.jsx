import React, { useState, useEffect } from 'react';
import { CreditCard, ShieldCheck, Server, ArrowRight, Database } from 'lucide-react';

export default function App() {
  const [ccNumber, setCcNumber] = useState('4111222233334444');
  const [amount, setAmount] = useState('199.99');
  const [loading, setLoading] = useState(false);
  const [networkTrace, setNetworkTrace] = useState(null);
  const [vaultState, setVaultState] = useState({});
  const [dbState, setDbState] = useState([]);

  const fetchStates = async () => {
      try {
          const vaultRes = await fetch('http://localhost:8000/vault/state');
          setVaultState(await vaultRes.json());
          
          const dbRes = await fetch('http://localhost:8080/api/database');
          setDbState(await dbRes.json());
      } catch(e) { console.error(e); }
  };

  const handleCheckout = async (e) => {
      e.preventDefault();
      setLoading(true);
      
      const payload = { credit_card_number: ccNumber, amount: parseFloat(amount) };
      
      try {
          // Send request TO THE PROXY, not the backend
          const res = await fetch('http://localhost:8000/checkout', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
          });
          const data = await res.json();
          
          setNetworkTrace({
              browserSent: payload,
              backendReceived: data.order
          });
          
          await fetchStates();
      } catch (e) {
          console.error(e);
      }
      setLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-8 font-sans">
      <div className="max-w-6xl mx-auto">
          
          <h1 className="text-3xl font-bold flex items-center gap-3 mb-8 text-slate-800">
              <ShieldCheck className="w-8 h-8 text-emerald-600"/> PCI-DSS Tokenization Architecture
          </h1>

          <div className="grid grid-cols-12 gap-8">
              
              {/* Left Column: Checkout Form */}
              <div className="col-span-4 bg-white p-6 rounded-xl shadow-lg border border-slate-200 h-fit">
                  <div className="flex items-center gap-2 mb-6 font-bold text-lg"><CreditCard className="text-indigo-600"/> Checkout</div>
                  <form onSubmit={handleCheckout} className="space-y-4">
                      <div>
                          <label className="block text-sm font-bold text-slate-500 mb-1">Credit Card Number</label>
                          <input 
                              type="text" value={ccNumber} onChange={e => setCcNumber(e.target.value)}
                              className="w-full border-2 border-slate-200 rounded p-3 font-mono text-slate-700 focus:border-indigo-500 outline-none"
                          />
                      </div>
                      <div>
                          <label className="block text-sm font-bold text-slate-500 mb-1">Order Amount ($)</label>
                          <input 
                              type="text" value={amount} onChange={e => setAmount(e.target.value)}
                              className="w-full border-2 border-slate-200 rounded p-3 font-mono text-slate-700 outline-none"
                          />
                      </div>
                      <button 
                          type="submit" disabled={loading}
                          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold p-3 rounded transition"
                      >
                          {loading ? 'Processing...' : 'Pay Securely'}
                      </button>
                  </form>
              </div>

              {/* Middle Column: Live Network Trace */}
              <div className="col-span-8 space-y-6">
                  {networkTrace ? (
                      <div className="bg-slate-900 p-6 rounded-xl shadow-lg text-slate-300 font-mono text-sm">
                          <h2 className="text-white font-bold text-lg mb-4 flex items-center gap-2"><Server className="text-indigo-400"/> Live Network Trace</h2>
                          
                          <div className="flex items-center justify-between mb-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                              <span>Browser</span>
                              <span>Node.js Tokenization Proxy</span>
                              <span>E-Commerce Backend</span>
                          </div>

                          <div className="flex items-center justify-between gap-4">
                              <div className="flex-1 bg-slate-800 p-4 rounded border border-red-500/50 text-red-400">
                                  // 1. Raw Payload Sent
                                  <pre className="mt-2 text-xs">{JSON.stringify(networkTrace.browserSent, null, 2)}</pre>
                              </div>
                              <ArrowRight className="w-6 h-6 text-slate-600 shrink-0"/>
                              <div className="flex-1 bg-slate-800 p-4 rounded border border-emerald-500/50 text-emerald-400">
                                  // 2. Tokenized Payload Arrives
                                  <pre className="mt-2 text-xs">{JSON.stringify({amount: networkTrace.backendReceived.amount, payment_token: networkTrace.backendReceived.payment_token}, null, 2)}</pre>
                              </div>
                          </div>
                      </div>
                  ) : (
                      <div className="bg-slate-200 border-2 border-dashed border-slate-300 p-12 rounded-xl text-center text-slate-500 font-bold">
                          Submit a payment to trace the PCI tokenization flow.
                      </div>
                  )}

                  {/* Databases State */}
                  <div className="grid grid-cols-2 gap-6">
                      <div className="bg-white p-6 rounded-xl shadow-lg border-t-4 border-indigo-600">
                          <h3 className="font-bold mb-4 flex items-center gap-2"><Database className="w-5 h-5 text-indigo-600"/> Secure Proxy Vault</h3>
                          <p className="text-xs text-slate-500 mb-4">Highly restricted DB storing mapping of Token to Encrypted PAN.</p>
                          <div className="bg-slate-50 p-4 rounded border font-mono text-xs overflow-auto h-48">
                              {Object.keys(vaultState).length === 0 ? <span className="text-slate-400">Vault Empty</span> : 
                                  Object.entries(vaultState).map(([token, cipher]) => (
                                      <div key={token} className="mb-2"><span className="text-emerald-600">{token}</span> : <span className="text-indigo-400">{cipher}</span></div>
                                  ))
                              }
                          </div>
                      </div>

                      <div className="bg-white p-6 rounded-xl shadow-lg border-t-4 border-slate-800">
                          <h3 className="font-bold mb-4 flex items-center gap-2"><Database className="w-5 h-5 text-slate-800"/> E-Commerce Database</h3>
                          <p className="text-xs text-slate-500 mb-4">Standard DB storing orders. Totally out of PCI-DSS scope.</p>
                          <div className="bg-slate-50 p-4 rounded border font-mono text-xs overflow-auto h-48">
                              {dbState.length === 0 ? <span className="text-slate-400">No Orders</span> : 
                                  dbState.map((order, i) => (
                                      <div key={i} className="mb-2 text-slate-700">{JSON.stringify(order)}</div>
                                  ))
                              }
                          </div>
                      </div>
                  </div>

              </div>
          </div>
      </div>
    </div>
  );
}
