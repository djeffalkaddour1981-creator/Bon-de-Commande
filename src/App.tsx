import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  FileText, 
  Download, 
  RefreshCw, 
  ClipboardList, 
  Building2, 
  Calendar, 
  Hash, 
  Info,
  CheckCircle2,
  AlertCircle,
  Eraser
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { OrderItem, PurchaseOrder, Supplier } from './types';
import { generateOrderPDF } from './services/pdfService';
import { cn } from './lib/utils';

const SUPPLIERS: Supplier[] = ["IPA", "RAYANOX", "IMC", "SAIDAL", "BIOPHARM", "Autre"];

export default function App() {
  const [order, setOrder] = useState<PurchaseOrder>(() => {
    const defaultOrder: PurchaseOrder = {
      orderNumber: '',
      date: new Date().toISOString().split('T')[0],
      supplier: 'IPA',
      internalRef: '',
      observations: '',
      items: Array.from({ length: 5 }, (_, i) => ({
        id: Math.random().toString(36).substr(2, 9),
        designation: '',
        unit: '',
        quantity: '',
        observation: ''
      }))
    };

    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = localStorage.getItem('purchase_order_data');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          return { ...defaultOrder, ...parsed };
        } catch (e) {
          console.error("Failed to parse saved order", e);
        }
      }
    }
    return defaultOrder;
  });

  const [customSupplier, setCustomSupplier] = useState(() => {
    if (typeof window !== 'undefined' && window.localStorage) {
      return localStorage.getItem('purchase_order_custom_supplier') || '';
    }
    return '';
  });

  const [showToast, setShowToast] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [showResetModal, setShowResetModal] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem('purchase_order_data', JSON.stringify(order));
    }
  }, [order]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.localStorage) {
      localStorage.setItem('purchase_order_custom_supplier', customSupplier);
    }
  }, [customSupplier]);

  const updateItem = (id: string, field: keyof OrderItem, value: any) => {
    setOrder(prev => ({
      ...prev,
      items: prev.items.map(item => item.id === id ? { ...item, [field]: value } : item)
    }));
  };

  const addItem = () => {
    setOrder(prev => ({
      ...prev,
      items: [...prev.items, {
        id: Math.random().toString(36).substr(2, 9),
        designation: '',
        unit: '',
        quantity: '',
        observation: ''
      }]
    }));
  };

  const removeItem = (id: string) => {
    if (order.items.length <= 1) return;
    setOrder(prev => ({
      ...prev,
      items: prev.items.filter(item => item.id !== id)
    }));
  };

  const removeEmptyRows = () => {
    const filteredItems = order.items.filter(item => item.designation.trim() !== "");
    if (filteredItems.length === 0) {
      setOrder(prev => ({
        ...prev,
        items: [{
          id: Math.random().toString(36).substr(2, 9),
          designation: '',
          unit: '',
          quantity: '',
          observation: ''
        }]
      }));
    } else {
      setOrder(prev => ({
        ...prev,
        items: filteredItems
      }));
    }
    triggerToast("Lignes vides supprimées");
  };

  const resetForm = () => {
    setOrder({
      orderNumber: '',
      date: new Date().toISOString().split('T')[0],
      supplier: 'IPA',
      internalRef: '',
      observations: '',
      items: Array.from({ length: 5 }, (_, i) => ({
        id: Math.random().toString(36).substr(2, 9),
        designation: '',
        unit: '',
        quantity: '',
        observation: ''
      }))
    });
    setCustomSupplier('');
    setShowResetModal(false);
    triggerToast("Formulaire réinitialisé");
  };

  const handleGeneratePDF = () => {
    const finalOrder = {
      ...order,
      supplier: order.supplier === 'Autre' ? customSupplier.trim() : order.supplier
    };

    if (!finalOrder.orderNumber.trim()) {
      triggerToast("Veuillez saisir un numéro de bon", "error");
      return;
    }

    if (!finalOrder.date) {
      triggerToast("Veuillez sélectionner une date", "error");
      return;
    }

    if (!finalOrder.supplier) {
      triggerToast("Veuillez spécifier un fournisseur", "error");
      return;
    }

    const validItems = finalOrder.items.filter(i => i.designation.trim() !== "");
    if (validItems.length === 0) {
      triggerToast("Veuillez ajouter au moins un article", "error");
      return;
    }

    // Validate quantities for all filled items
    const hasInvalidQuantity = validItems.some(
      item => !item.quantity || isNaN(Number(item.quantity)) || Number(item.quantity) <= 0
    );

    if (hasInvalidQuantity) {
      triggerToast("Veuillez saisir une quantité valide (> 0) pour chaque article", "error");
      return;
    }

    triggerToast("Génération du PDF en cours...");
    
    generateOrderPDF(finalOrder)
      .then(() => {
        triggerToast("PDF généré avec succès !");
      })
      .catch((err) => {
        console.error(err);
        triggerToast("Erreur lors de la génération du PDF", "error");
      });
  };

  const triggerToast = (msg: string, type: "success" | "error" = "success") => {
    setToastMsg(msg);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const filledItemsCount = order.items.filter(i => i.designation.trim() !== "").length;
  const hasValidQuantities = filledItemsCount > 0 && order.items
    .filter(i => i.designation.trim() !== "")
    .every(i => i.quantity && !isNaN(Number(i.quantity)) && Number(i.quantity) > 0);
  
  const isSupplierValid = order.supplier !== 'Autre' || customSupplier.trim() !== '';
  
  const progressSteps = [
    order.orderNumber.trim() !== '',
    order.date !== '',
    isSupplierValid,
    filledItemsCount > 0,
    hasValidQuantities
  ];
  
  const completedSteps = progressSteps.filter(Boolean).length;
  const progress = Math.round((completedSteps / progressSteps.length) * 100);

  return (
    <div className="min-h-screen bg-[#f0faf9] text-[#0d2b27] font-sans selection:bg-teal-100">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#007a6e] via-[#00a896] to-[#00c9b1] relative overflow-hidden shadow-lg">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 via-orange-300 to-orange-500" />
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row items-center gap-6 relative z-10">
          <div className="relative group">
            <div className="w-24 h-24 rounded-3xl bg-white p-2 shadow-2xl shadow-teal-900/20 flex items-center justify-center overflow-hidden border-4 border-white/20">
              <img 
                src="https://upload.wikimedia.org/wikipedia/commons/thumb/a/a7/Seal_of_Algeria.svg/240px-Seal_of_Algeria.svg.png" 
                alt="Logo Santé Algérie" 
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-emerald-500 rounded-full border-4 border-[#f0faf9] flex items-center justify-center shadow-lg">
              <div className="w-3 h-3 relative flex items-center justify-center">
                <div className="absolute w-3 h-0.5 bg-white rounded-full" />
                <div className="absolute w-0.5 h-3 bg-white rounded-full" />
              </div>
            </div>
          </div>
          
          <div className="flex-1 text-center md:text-left">
            <p className="text-[10px] uppercase tracking-widest text-white/60 mb-1 font-semibold">
              République Algérienne · Ministère de la Santé · Sidi Bel Abbès
            </p>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white leading-tight font-display">
              Hôpital Mixte Tabia <br className="hidden md:block" />
              <span className="text-white/90">Défunt Moudjahid BOURAS Miloud</span>
            </h1>
            <p className="text-sm text-white/50 mt-2 font-medium">
              Pharmacie Centrale — Générateur de Bons de Commande
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 text-center min-w-[160px]">
            <p className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Bon de Commande</p>
            <p className="text-2xl font-black text-white my-1">{order.orderNumber || "—"}</p>
            <p className="text-[10px] text-white/40">
              {order.date ? new Date(order.date).toLocaleDateString('fr-DZ', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-8 items-start">
        {/* Sidebar */}
        <aside className="space-y-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl shadow-sm border border-teal-50 overflow-hidden"
          >
            <div className="bg-gradient-to-r from-teal-50 to-transparent p-6 border-b border-teal-100 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-md shadow-teal-200">
                <ClipboardList size={20} />
              </div>
              <div>
                <h2 className="font-bold text-sm">Paramètres du bon</h2>
                <p className="text-[10px] text-teal-600/60 font-semibold uppercase tracking-wider">Informations générales</p>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Progress */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-teal-800/50">
                  <span>Complétion</span>
                  <span className="text-teal-600">{progress}%</span>
                </div>
                <div className="h-2 bg-teal-50 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    className="h-full bg-gradient-to-r from-teal-600 to-teal-400 rounded-full"
                  />
                </div>
              </div>

              {/* Form Fields */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-teal-800/60 flex items-center gap-1.5">
                    <Hash size={12} /> Numéro du bon <span className="text-orange-500">*</span>
                  </label>
                  <input 
                    type="text" 
                    value={order.orderNumber}
                    onChange={(e) => setOrder(prev => ({ ...prev, orderNumber: e.target.value }))}
                    placeholder="Ex: 2025/001"
                    className="w-full bg-teal-50/50 border-2 border-teal-100 rounded-xl px-4 py-2.5 text-sm focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 transition-all outline-none font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-teal-800/60 flex items-center gap-1.5">
                    <Calendar size={12} /> Date du bon <span className="text-orange-500">*</span>
                  </label>
                  <input 
                    type="date" 
                    value={order.date}
                    onChange={(e) => setOrder(prev => ({ ...prev, date: e.target.value }))}
                    className="w-full bg-teal-50/50 border-2 border-teal-100 rounded-xl px-4 py-2.5 text-sm focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 transition-all outline-none font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-teal-800/60 flex items-center gap-1.5">
                    <Building2 size={12} /> Fournisseur <span className="text-orange-500">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {SUPPLIERS.map(s => (
                      <button
                        key={s}
                        onClick={() => setOrder(prev => ({ ...prev, supplier: s }))}
                        className={cn(
                          "py-2 text-[10px] font-bold rounded-lg border-2 transition-all",
                          order.supplier === s 
                            ? "bg-teal-600 border-teal-600 text-white shadow-md shadow-teal-200" 
                            : "bg-teal-50/50 border-teal-100 text-teal-800/60 hover:border-teal-300"
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {order.supplier === 'Autre' && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="space-y-1.5"
                  >
                    <input 
                      type="text" 
                      value={customSupplier}
                      onChange={(e) => setCustomSupplier(e.target.value)}
                      placeholder="Nom du fournisseur..."
                      className="w-full bg-teal-50/50 border-2 border-teal-100 rounded-xl px-4 py-2.5 text-sm focus:border-teal-500 transition-all outline-none font-medium"
                    />
                  </motion.div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-teal-800/60 flex items-center gap-1.5">
                    <Info size={12} /> Référence interne
                  </label>
                  <input 
                    type="text" 
                    value={order.internalRef}
                    onChange={(e) => setOrder(prev => ({ ...prev, internalRef: e.target.value }))}
                    placeholder="Ex: PHAR-2025-Q1"
                    className="w-full bg-teal-50/50 border-2 border-teal-100 rounded-xl px-4 py-2.5 text-sm focus:border-teal-500 transition-all outline-none font-medium"
                  />
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-3xl shadow-sm border border-teal-50 p-6 space-y-3"
          >
            <button 
              onClick={handleGeneratePDF}
              className={cn(
                "w-full py-3.5 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2",
                progress === 100 
                  ? "bg-gradient-to-r from-orange-600 to-orange-400 text-white shadow-lg shadow-orange-200 hover:shadow-orange-300 hover:-translate-y-0.5" 
                  : "bg-teal-50 text-teal-600/50 hover:bg-teal-100 hover:text-teal-700"
              )}
            >
              <Download size={18} /> Générer le PDF
            </button>
            <button 
              onClick={() => setShowResetModal(true)}
              className="w-full bg-white border-2 border-teal-100 text-teal-800/60 py-3.5 rounded-2xl font-bold text-sm hover:border-teal-500 hover:text-teal-600 transition-all flex items-center justify-center gap-2"
            >
              <RefreshCw size={18} /> Réinitialiser
            </button>
          </motion.div>
        </aside>

        {/* Main Content */}
        <section className="space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Lignes", value: order.items.length, icon: <ClipboardList className="text-teal-600" size={16} /> },
              { label: "Remplies", value: filledItemsCount, icon: <CheckCircle2 className="text-emerald-600" size={16} /> },
              { label: "Total Qté", value: order.items.reduce((acc, curr) => acc + (Number(curr.quantity) || 0), 0), icon: <Plus className="text-orange-600" size={16} /> }
            ].map((stat, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 + i * 0.05 }}
                className="bg-white p-4 rounded-2xl border border-teal-50 shadow-sm flex flex-col items-center text-center"
              >
                <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center mb-2">
                  {stat.icon}
                </div>
                <p className="text-2xl font-black text-teal-900">{stat.value}</p>
                <p className="text-[9px] uppercase tracking-widest font-bold text-teal-800/40">{stat.label}</p>
              </motion.div>
            ))}
          </div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-3xl shadow-sm border border-teal-50 overflow-hidden"
          >
            <div className="bg-gradient-to-r from-teal-50 to-transparent p-6 border-b border-teal-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-md shadow-teal-200">
                  <FileText size={20} />
                </div>
                <div>
                  <h2 className="font-bold text-sm">Articles commandés</h2>
                  <p className="text-[10px] text-teal-600/60 font-semibold uppercase tracking-wider">Désignation · Unité · Quantité</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={removeEmptyRows}
                  title="Supprimer les lignes vides"
                  className="bg-white border-2 border-teal-100 text-teal-600 p-2 rounded-xl hover:border-teal-500 transition-all"
                >
                  <Eraser size={20} />
                </button>
                <button 
                  onClick={addItem}
                  title="Ajouter une ligne"
                  className="bg-teal-600 text-white p-2 rounded-xl shadow-md shadow-teal-200 hover:scale-110 transition-transform"
                >
                  <Plus size={20} />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-teal-50/30">
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-teal-800/40 w-12 text-center">#</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-teal-800/40">Désignation du produit</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-teal-800/40 w-32">Unité</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-teal-800/40 w-24">Qté</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-teal-800/40">Observation</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-teal-800/40 w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-teal-50">
                  <AnimatePresence initial={false}>
                    {order.items.map((item, index) => (
                      <motion.tr 
                        key={item.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        className="hover:bg-teal-50/20 transition-colors group"
                      >
                        <td className="px-6 py-4 text-xs font-black text-teal-600/40 text-center">{index + 1}</td>
                        <td className="px-6 py-4">
                          <input 
                            type="text" 
                            value={item.designation}
                            onChange={(e) => updateItem(item.id, 'designation', e.target.value)}
                            placeholder="Désignation..."
                            className="w-full bg-transparent border-none focus:ring-0 text-sm font-medium placeholder:text-teal-200"
                          />
                        </td>
                        <td className="px-6 py-4">
                          <input 
                            type="text" 
                            value={item.unit}
                            onChange={(e) => updateItem(item.id, 'unit', e.target.value)}
                            placeholder="boîte, flacon..."
                            className="w-full bg-transparent border-none focus:ring-0 text-sm font-medium placeholder:text-teal-200"
                          />
                        </td>
                        <td className="px-6 py-4">
                          <input 
                            type="number" 
                            value={item.quantity}
                            onChange={(e) => updateItem(item.id, 'quantity', e.target.value === '' ? '' : parseInt(e.target.value))}
                            placeholder="0"
                            className="w-full bg-transparent border-none focus:ring-0 text-sm font-black text-teal-600 placeholder:text-teal-200 text-center"
                          />
                        </td>
                        <td className="px-6 py-4">
                          <input 
                            type="text" 
                            value={item.observation}
                            onChange={(e) => updateItem(item.id, 'observation', e.target.value)}
                            placeholder="..."
                            className="w-full bg-transparent border-none focus:ring-0 text-sm font-medium placeholder:text-teal-200"
                          />
                        </td>
                        <td className="px-6 py-4">
                          <button 
                            onClick={() => removeItem(item.id)}
                            className="text-teal-200 hover:text-orange-500 transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>

            <div className="p-6 bg-teal-50/20 border-t border-teal-100">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-teal-800/60">Observations générales</label>
                <textarea 
                  value={order.observations}
                  onChange={(e) => setOrder(prev => ({ ...prev, observations: e.target.value }))}
                  placeholder="Conditions de livraison, remarques particulières..."
                  className="w-full bg-white border-2 border-teal-100 rounded-2xl p-4 text-sm focus:border-teal-500 transition-all outline-none min-h-[100px] resize-none font-medium"
                />
              </div>
            </div>
          </motion.div>
        </section>
      </main>

      {/* Toast */}
      <AnimatePresence>
        {showToast && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className={cn(
              "fixed bottom-8 right-8 px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 z-50 border",
              toastMsg.includes("succès") 
                ? "bg-[#007a6e] text-white border-white/10" 
                : "bg-orange-50 text-orange-800 border-orange-100"
            )}
          >
            {toastMsg.includes("succès") ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
            <span className="text-sm font-bold">{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reset Confirmation Modal */}
      <AnimatePresence>
        {showResetModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowResetModal(false)}
              className="absolute inset-0 bg-[#0d2b27]/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-teal-50 p-8 max-w-sm w-full text-center"
            >
              <div className="w-16 h-16 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto mb-6">
                <RefreshCw size={32} />
              </div>
              <h3 className="text-xl font-black text-teal-900 mb-2">Réinitialiser ?</h3>
              <p className="text-sm text-teal-800/60 mb-8 font-medium">
                Toutes les données saisies seront définitivement effacées. Cette action est irréversible.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => setShowResetModal(false)}
                  className="py-3 px-4 rounded-xl font-bold text-sm text-teal-800/40 hover:bg-teal-50 transition-colors"
                >
                  Annuler
                </button>
                <button 
                  onClick={resetForm}
                  className="py-3 px-4 rounded-xl font-bold text-sm bg-orange-600 text-white shadow-lg shadow-orange-200 hover:bg-orange-700 transition-colors"
                >
                  Confirmer
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-6 py-12 text-center border-t border-teal-100/50">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-teal-800/30">
          Système de Gestion de Pharmacie · Hôpital Mixte Tabia · {new Date().getFullYear()}
        </p>
      </footer>
    </div>
  );
}
